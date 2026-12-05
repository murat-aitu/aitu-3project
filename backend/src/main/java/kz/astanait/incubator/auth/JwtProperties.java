package kz.astanait.incubator.auth;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * app.jwt.*: секрет подписи (JWT_SECRET, только из окружения), обязательность секрета, срок жизни и issuer.
 */
@ConfigurationProperties("app.jwt")
public record JwtProperties(String secret, boolean requireSecret, Duration ttl, String issuer) {

    public JwtProperties {
        ttl = ttl == null ? Duration.ofHours(12) : ttl;
        issuer = issuer == null || issuer.isBlank() ? "incubator-backend" : issuer;
    }
}
