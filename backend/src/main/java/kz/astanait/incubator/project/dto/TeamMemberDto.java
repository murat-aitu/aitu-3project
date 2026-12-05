package kz.astanait.incubator.project.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import kz.astanait.incubator.project.TeamMember;

/** TeamMember из web/src/domain/types.ts. */
public record TeamMemberDto(
        UUID userId,
        @NotBlank(message = "Укажите имя участника команды")
        @Size(max = 200, message = "Имя участника не длиннее 200 символов")
        String fullName,
        @Size(max = 200, message = "Роль в команде не длиннее 200 символов")
        String roleInTeam) {

    public static TeamMemberDto from(TeamMember m) {
        return new TeamMemberDto(m.getUserId(), m.getFullName(), m.getRoleInTeam());
    }

    public TeamMember toEntity() {
        return new TeamMember(userId, fullName.trim(), roleInTeam == null ? "" : roleInTeam.trim());
    }
}
