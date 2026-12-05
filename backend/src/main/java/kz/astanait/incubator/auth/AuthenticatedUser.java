package kz.astanait.incubator.auth;

import java.util.UUID;

import kz.astanait.incubator.user.Role;
import kz.astanait.incubator.user.User;

/** Пользователь текущего запроса. Роль берётся из базы, а не из токена. */
public record AuthenticatedUser(UUID id, String fullName, Role role) {

    public static AuthenticatedUser from(User user) {
        return new AuthenticatedUser(user.getId(), user.getFullName(), user.getRole());
    }
}
