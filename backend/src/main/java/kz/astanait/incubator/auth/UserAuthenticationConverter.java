package kz.astanait.incubator.auth;

import java.util.Optional;
import java.util.UUID;

import kz.astanait.incubator.user.User;
import kz.astanait.incubator.user.UserRepository;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Component;

/**
 * Превращает проверенный JWT в пользователя платформы.
 * sub ищется сначала как наш UUID, затем как external_id: так токены MyDU (sub = id в MyDU)
 * заработают после смены JwtDecoder на OIDC, без правки контроллеров и сервисов.
 */
@Component
public class UserAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserRepository users;

    public UserAuthenticationConverter(UserRepository users) {
        this.users = users;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        String subject = jwt.getSubject();
        if (subject == null || subject.isBlank()) {
            throw new InvalidBearerTokenException("В токене нет идентификатора пользователя.");
        }
        User user = parseUuid(subject).flatMap(users::findById)
                .or(() -> users.findByExternalId(subject))
                .orElseThrow(() -> new InvalidBearerTokenException("Пользователь из токена не найден."));
        return new UserAuthenticationToken(jwt, AuthenticatedUser.from(user));
    }

    private static Optional<UUID> parseUuid(String value) {
        try {
            return Optional.of(UUID.fromString(value));
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
