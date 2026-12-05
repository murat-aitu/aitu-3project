package kz.astanait.incubator.user;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import kz.astanait.incubator.common.ApiException;
import kz.astanait.incubator.user.dto.UserResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository users;

    public UserService(UserRepository users) {
        this.users = users;
    }

    public UserResponse getProfile(UUID userId) {
        return UserResponse.from(getEntity(userId));
    }

    public User getEntity(UUID userId) {
        return users.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Пользователь не найден."));
    }

    /** Список для экрана выбора демо-пользователя: студенты, затем остальные роли. */
    public List<UserResponse> listDemoUsers() {
        return users.findAll().stream()
                .sorted(Comparator.comparing(User::getRole)
                        .thenComparing(u -> u.getExternalId() == null ? "" : u.getExternalId()))
                .map(UserResponse::from)
                .toList();
    }

    /**
     * Демо-пользователь по роли или по id. id принимается как UUID или как демо-идентификатор
     * (u-student-1), чтобы веб-клиент мог восстановить старую сессию.
     */
    public User findDemoUser(Role role, String userId) {
        boolean hasRole = role != null;
        boolean hasId = userId != null && !userId.isBlank();
        if (hasRole == hasId) {
            throw ApiException.badRequest("Укажите ровно одно поле: role или userId.");
        }
        if (hasRole) {
            return users.findFirstByRoleOrderByExternalIdAsc(role)
                    .orElseThrow(() -> ApiException.notFound("Демо-пользователь с ролью " + role + " не найден."));
        }
        String id = userId.trim();
        return parseUuid(id).flatMap(users::findById)
                .or(() -> users.findByExternalId(id))
                .orElseThrow(() -> ApiException.notFound("Демо-пользователь '" + id + "' не найден."));
    }

    private static Optional<UUID> parseUuid(String value) {
        try {
            return Optional.of(UUID.fromString(value));
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
