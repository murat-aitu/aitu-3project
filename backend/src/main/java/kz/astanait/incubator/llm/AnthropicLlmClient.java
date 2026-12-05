package kz.astanait.incubator.llm;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

/**
 * Claude Messages API (POST /v1/messages) через Spring RestClient. Включается при llm.provider=anthropic.
 * Ключ только из LLM_API_KEY; в журнал не пишется. Без temperature и prefill: текущие модели их не принимают.
 */
@Component
@ConditionalOnProperty(name = "llm.provider", havingValue = "anthropic")
public class AnthropicLlmClient implements LlmClient {

    private static final Logger log = LoggerFactory.getLogger(AnthropicLlmClient.class);
    private static final String API_VERSION = "2026-10-21";
    private static final String FALLBACK_BETA = "server-side-fallback-2026-07-01";

    private final LlmProperties props;
    private final RestClient http;

    public AnthropicLlmClient(LlmProperties props, RestClient.Builder builder) {
        this.props = props;
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(client);
        factory.setReadTimeout(props.timeout());
        this.http = builder
                .baseUrl(props.baseUrl())
                .requestFactory(factory)
                .defaultHeader("anthropic-version", API_VERSION)
                .build();
        if (!props.hasApiKey()) {
            log.warn("llm.provider=anthropic, но LLM_API_KEY не задан: вызовы модели будут завершаться ошибкой");
        }
        log.info("LLM: Anthropic, модель {}, effort {}, таймаут {}", props.model(), props.effort(), props.timeout());
    }

    @Override
    public String complete(String system, String user, LlmOptions options) {
        if (!props.hasApiKey()) {
            throw new LlmException("не задан ключ модели (LLM_API_KEY)");
        }
        boolean fallbacks = "default".equalsIgnoreCase(trimToEmpty(props.fallbacks()));
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", props.model());
        body.put("max_tokens", options.maxTokens());
        body.put("system", system);
        body.put("messages", List.of(Map.of("role", "user", "content", user)));
        if (!trimToEmpty(props.effort()).isEmpty()) {
            body.put("output_config", Map.of("effort", props.effort().trim()));
        }
        if (fallbacks) {
            body.put("fallbacks", "default");
        }

        long started = System.nanoTime();
        try {
            JsonNode response = http.post()
                    .uri("/v1/messages")
                    .header("x-api-key", props.apiKey())
                    .headers(h -> {
                        if (fallbacks) {
                            h.add("anthropic-beta", FALLBACK_BETA);
                        }
                    })
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
            String text = extractText(response);
            log.info("LLM {}: ответ за {} мс", options.operation(), (System.nanoTime() - started) / 1_000_000);
            return text;
        } catch (RestClientResponseException e) {
            throw mapError(e);
        } catch (ResourceAccessException e) {
            log.warn("LLM {}: нет ответа: {}", options.operation(), e.getMessage());
            throw new LlmException("модель не ответила вовремя или недоступна сеть", e);
        } catch (RestClientException e) {
            log.warn("LLM {}: ошибка клиента: {}", options.operation(), e.getMessage());
            throw new LlmException("не удалось обратиться к модели", e);
        }
    }

    @Override
    public String modelName() {
        return props.model();
    }

    private String extractText(JsonNode response) {
        if (response == null) {
            throw new LlmException("модель вернула пустой ответ");
        }
        String stopReason = response.path("stop_reason").asText("");
        if ("refusal".equals(stopReason)) {
            throw new LlmException("модель отказалась обрабатывать запрос");
        }
        if ("max_tokens".equals(stopReason)) {
            throw new LlmException("ответ модели не поместился в лимит длины");
        }
        String served = response.path("model").asText("");
        if (!served.isEmpty() && !served.equals(props.model())) {
            log.warn("LLM: ответ сформировала модель {} вместо {} (серверный запасной вариант после отказа)",
                    served, props.model());
        }
        StringBuilder text = new StringBuilder();
        for (JsonNode block : response.path("content")) {
            if ("text".equals(block.path("type").asText())) {
                text.append(block.path("text").asText());
            }
        }
        if (text.isEmpty()) {
            throw new LlmException("модель вернула пустой ответ");
        }
        return text.toString();
    }

    private LlmException mapError(RestClientResponseException e) {
        int status = e.getStatusCode().value();
        log.warn("LLM: HTTP {} от Messages API: {}", status, abbreviate(e.getResponseBodyAsString()));
        String message = switch (status) {
            case 400 -> "некорректный запрос к модели (проверьте llm.model и параметры)";
            case 401, 403 -> "ключ LLM_API_KEY недействителен или нет доступа к модели";
            case 404 -> "модель " + props.model() + " не найдена";
            case 413 -> "описание проекта слишком большое для модели";
            case 429 -> "превышен лимит запросов к модели, попробуйте через минуту";
            default -> "сервис модели временно недоступен";
        };
        return new LlmException(message, e);
    }

    private static String trimToEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private static String abbreviate(String value) {
        if (value == null) {
            return "";
        }
        return value.length() > 500 ? value.substring(0, 500) + "..." : value;
    }
}
