package kz.astanait.incubator.project;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Участник команды проекта. userId есть, если участник зарегистрирован на платформе. */
@Embeddable
public class TeamMember {

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "role_in_team", nullable = false)
    private String roleInTeam;

    protected TeamMember() {
        // для JPA
    }

    public TeamMember(UUID userId, String fullName, String roleInTeam) {
        this.userId = userId;
        this.fullName = fullName;
        this.roleInTeam = roleInTeam == null ? "" : roleInTeam;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getFullName() {
        return fullName;
    }

    public String getRoleInTeam() {
        return roleInTeam;
    }
}
