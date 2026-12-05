package kz.astanait.incubator.auth;

import java.util.List;

import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

/** Аутентификация по JWT с пользователем платформы в качестве principal. */
public class UserAuthenticationToken extends AbstractAuthenticationToken {

    private final AuthenticatedUser user;
    private final transient Jwt jwt;

    public UserAuthenticationToken(Jwt jwt, AuthenticatedUser user) {
        super(List.of(new SimpleGrantedAuthority("ROLE_" + user.role().name())));
        this.user = user;
        this.jwt = jwt;
        setAuthenticated(true);
    }

    @Override
    public AuthenticatedUser getPrincipal() {
        return user;
    }

    @Override
    public Object getCredentials() {
        return jwt.getTokenValue();
    }

    @Override
    public String getName() {
        return user.id().toString();
    }
}
