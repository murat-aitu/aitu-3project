package kz.astanait.incubator.user.dto;

import java.util.UUID;

import kz.astanait.incubator.user.Role;
import kz.astanait.incubator.user.User;

/** User из web/src/domain/types.ts. */
public record UserResponse(
        UUID id,
        String fullName,
        String email,
        Role role,
        String school,
        Integer course) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole(),
                user.getSchool(), user.getCourse());
    }
}
