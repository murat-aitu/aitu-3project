package kz.astanait.incubator.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import kz.astanait.incubator.user.Role;

/** Ровно одно из полей: role (STUDENT, MENTOR, MANAGEMENT) или userId (UUID либо демо-id вида u-student-1). */
public record DemoLoginRequest(
        @Schema(description = "Войти первым демо-пользователем этой роли", example = "STUDENT")
        Role role,
        @Schema(description = "Войти конкретным пользователем: UUID или демо-id", example = "u-student-1")
        String userId) {
}
