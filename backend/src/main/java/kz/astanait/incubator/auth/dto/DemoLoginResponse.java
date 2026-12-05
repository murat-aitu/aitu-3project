package kz.astanait.incubator.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import kz.astanait.incubator.user.dto.UserResponse;

public record DemoLoginResponse(
        @Schema(description = "JWT для заголовка Authorization: Bearer <token>, живёт 12 часов")
        String token,
        UserResponse user) {
}
