package kz.astanait.incubator.user;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import kz.astanait.incubator.common.BaseEntity;

@Entity
@Table(name = "users")
public class User extends BaseEntity {

    /** Идентификатор во внешней системе (MyDU). В демо: u-student-1 и т.п. */
    @Column(name = "external_id")
    private String externalId;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "email", nullable = false)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false)
    private Role role;

    @Column(name = "school")
    private String school;

    @Column(name = "course")
    private Integer course;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected User() {
        // для JPA
    }

    public User(UUID id, String externalId, String fullName, String email, Role role, String school,
                Integer course, Instant createdAt) {
        super(id);
        this.externalId = externalId;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.school = school;
        this.course = course;
        this.createdAt = createdAt;
    }

    public String getExternalId() {
        return externalId;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public Role getRole() {
        return role;
    }

    public String getSchool() {
        return school;
    }

    public Integer getCourse() {
        return course;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
