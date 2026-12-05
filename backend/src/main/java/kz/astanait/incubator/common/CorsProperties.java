package kz.astanait.incubator.common;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** app.cors.allowed-origins: список origin через запятую (переменная окружения CORS_ORIGINS). */
@ConfigurationProperties("app.cors")
public record CorsProperties(List<String> allowedOrigins) {

    public CorsProperties {
        allowedOrigins = allowedOrigins == null ? List.of()
                : allowedOrigins.stream().map(String::trim).filter(s -> !s.isEmpty()).toList();
    }
}
