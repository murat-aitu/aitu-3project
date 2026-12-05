package kz.astanait.incubator.auth;

import java.util.UUID;

import kz.astanait.incubator.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Единственный способ узнать пользователя запроса. Никаких ownerId/authorId из тела запроса. */
@Component
public class CurrentUser {

    public AuthenticatedUser get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthenticatedUser user) {
            return user;
        }
        throw new ApiException(HttpStatus.UNAUTHORIZED, "Требуется вход", "Войдите в систему, чтобы продолжить.");
    }

    public UUID id() {
        return get().id();
    }
}
