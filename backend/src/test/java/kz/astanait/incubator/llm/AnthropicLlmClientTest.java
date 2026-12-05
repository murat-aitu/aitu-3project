package kz.astanait.incubator.llm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

/**
 * Адаптер Messages API против локальной HTTP-заглушки на 127.0.0.1: настоящая модель не вызывается.
 * Ключ генерируется в тесте и нигде не хранится.
 */
class AnthropicLlmClientTest {

    private static final String OK_BODY = """
            {"model":"claude-sonnet-5-5","stop_reason":"end_turn","content":[
              {"type":"thinking","thinking":"рассуждения не попадают в ответ"},
              {"type":"text","text":"{\\"criteria\\":"},
              {"type":"text","text":"[]}"}]}""";

    private final ObjectMapper json = new ObjectMapper();
    private final String apiKey = "k-" + UUID.randomUUID();
    private final AtomicReference<Headers> lastHeaders = new AtomicReference<>();
    private final AtomicReference<String> lastBody = new AtomicReference<>();
    private volatile int replyStatus = 200;
    private volatile String replyBody = OK_BODY;
    private volatile long replyDelayMs;
    private HttpServer server;

    @BeforeEach
    void startStub() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/messages", exchange -> {
            lastHeaders.set(exchange.getRequestHeaders());
            lastBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            if (replyDelayMs > 0) {
                try {
                    Thread.sleep(replyDelayMs);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            }
            byte[] bytes = replyBody.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(replyStatus, bytes.length);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(bytes);
            }
        });
        server.start();
    }

    @AfterEach
    void stopStub() {
        server.stop(0);
    }

    @Test
    void sendsMessagesRequestAndJoinsTextBlocks() throws Exception {
        String text = client("", Duration.ofSeconds(5)).complete("системный промпт", "<project>{}</project>",
                new LlmOptions(16000, LlmOptions.EVALUATION));

        assertThat(text).isEqualTo("{\"criteria\":[]}");
        Headers headers = lastHeaders.get();
        assertThat(headers.getFirst("x-api-key")).isEqualTo(apiKey);
        assertThat(headers.getFirst("anthropic-version")).isEqualTo("2026-10-21");
        assertThat(headers.getFirst("anthropic-beta")).isNull();
        JsonNode body = json.readTree(lastBody.get());
        assertThat(body.get("model").asText()).isEqualTo("claude-sonnet-5-5");
        assertThat(body.get("max_tokens").asInt()).isEqualTo(16000);
        assertThat(body.get("system").asText()).isEqualTo("системный промпт");
        assertThat(body.get("messages").get(0).get("role").asText()).isEqualTo("user");
        assertThat(body.get("messages").get(0).get("content").asText()).isEqualTo("<project>{}</project>");
        assertThat(body.get("output_config").get("effort").asText()).isEqualTo("low");
        assertThat(body.has("fallbacks")).isFalse();
        assertThat(body.has("temperature")).isFalse();
        assertThat(body.has("thinking")).isFalse();
    }

    @Test
    void refusalFallbackIsOptIn() throws Exception {
        client("default", Duration.ofSeconds(5)).complete("s", "u", new LlmOptions(100, LlmOptions.EVALUATION));

        assertThat(lastHeaders.get().getFirst("anthropic-beta")).isEqualTo("server-side-fallback-2026-07-01");
        assertThat(json.readTree(lastBody.get()).get("fallbacks").asText()).isEqualTo("default");
    }

    @Test
    void refusalAndTruncationAreErrors() {
        replyBody = "{\"model\":\"claude-sonnet-5-5\",\"stop_reason\":\"refusal\",\"content\":[]}";
        assertThatThrownBy(() -> call(Duration.ofSeconds(5)))
                .isInstanceOf(LlmException.class)
                .hasMessage("модель отказалась обрабатывать запрос");

        replyBody = "{\"model\":\"claude-sonnet-5-5\",\"stop_reason\":\"max_tokens\","
                + "\"content\":[{\"type\":\"text\",\"text\":\"{\\\"criteria\\\":[\"}]}";
        assertThatThrownBy(() -> call(Duration.ofSeconds(5)))
                .isInstanceOf(LlmException.class)
                .hasMessage("ответ модели не поместился в лимит длины");
    }

    @Test
    void httpErrorsBecomeReadableMessages() {
        replyStatus = 429;
        replyBody = "{\"type\":\"error\",\"error\":{\"type\":\"rate_limit_error\",\"message\":\"slow down\"}}";
        assertThatThrownBy(() -> call(Duration.ofSeconds(5)))
                .isInstanceOf(LlmException.class)
                .hasMessage("превышен лимит запросов к модели, попробуйте через минуту");

        replyStatus = 401;
        assertThatThrownBy(() -> call(Duration.ofSeconds(5)))
                .hasMessage("ключ LLM_API_KEY недействителен или нет доступа к модели");

        replyStatus = 529;
        assertThatThrownBy(() -> call(Duration.ofSeconds(5)))
                .hasMessage("сервис модели временно недоступен");
    }

    @Test
    void timeoutIsReported() {
        replyDelayMs = 1500;
        assertThatThrownBy(() -> call(Duration.ofMillis(300)))
                .isInstanceOf(LlmException.class)
                .hasMessage("модель не ответила вовремя или недоступна сеть");
    }

    @Test
    void missingKeyFailsWithoutNetworkCall() {
        LlmProperties props = new LlmProperties("anthropic", "", "claude-sonnet-5-5", baseUrl(),
                Duration.ofSeconds(5), 16000, "low", "", Duration.ZERO, null);
        AnthropicLlmClient client = new AnthropicLlmClient(props, RestClient.builder());

        assertThatThrownBy(() -> client.complete("s", "u", new LlmOptions(100, LlmOptions.EVALUATION)))
                .isInstanceOf(LlmException.class)
                .hasMessageContaining("LLM_API_KEY");
        assertThat(lastBody.get()).isNull();
    }

    private String call(Duration timeout) {
        return client("", timeout).complete("s", "u", new LlmOptions(100, LlmOptions.EVALUATION));
    }

    private AnthropicLlmClient client(String fallbacks, Duration timeout) {
        LlmProperties props = new LlmProperties("anthropic", apiKey, "claude-sonnet-5-5", baseUrl(), timeout, 16000,
                "low", fallbacks, Duration.ZERO, null);
        return new AnthropicLlmClient(props, RestClient.builder());
    }

    private String baseUrl() {
        return "http://127.0.0.1:" + server.getAddress().getPort();
    }
}
