package kz.astanait.incubator.llm;

import java.time.Duration;
import java.util.Set;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * llm.*: провайдер, модель и параметры вызова. Ключ берётся только из переменной окружения LLM_API_KEY.
 *
 * @param provider  fake (заглушка) или anthropic
 * @param effort    глубина рассуждений модели (low, medium, high); пусто: значение модели по умолчанию
 * @param fallbacks    default: серверный запасной вариант модели при отказе (refusal); пусто: выключено
 * @param retryBackoff пауза перед повтором вызова после ошибки
 */
@ConfigurationProperties("llm")
public record LlmProperties(
        String provider,
        String apiKey,
        String model,
        String baseUrl,
        Duration timeout,
        int maxTokens,
        String effort,
        String fallbacks,
        Duration retryBackoff,
        Fake fake) {

    private static final Set<String> PROVIDERS = Set.of("fake", "anthropic");

    public LlmProperties {
        provider = provider == null || provider.isBlank() ? "fake" : provider.trim().toLowerCase();
        if (!PROVIDERS.contains(provider)) {
            throw new IllegalArgumentException("llm.provider: ожидается fake или anthropic, получено '" + provider + "'");
        }
        timeout = timeout == null ? Duration.ofSeconds(60) : timeout;
        maxTokens = maxTokens <= 0 ? 16000 : maxTokens;
        retryBackoff = retryBackoff == null ? Duration.ofSeconds(2) : retryBackoff;
        fake = fake == null ? new Fake(Duration.ofSeconds(3)) : fake;
    }

    public boolean hasApiKey() {
        return apiKey != null && !apiKey.isBlank();
    }

    /** @param delay имитация времени работы модели */
    public record Fake(Duration delay) {
        public Fake {
            delay = delay == null ? Duration.ZERO : delay;
        }
    }
}
