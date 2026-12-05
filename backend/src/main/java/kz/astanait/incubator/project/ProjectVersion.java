package kz.astanait.incubator.project;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import kz.astanait.incubator.common.BaseEntity;

/** Снимок проекта на конкретную версию: JSON в TEXT (одинаково работает в H2 и PostgreSQL). */
@Entity
@Table(name = "project_versions")
public class ProjectVersion extends BaseEntity {

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "version", nullable = false, updatable = false)
    private int version;

    @Column(name = "payload", nullable = false, updatable = false)
    private String payload;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ProjectVersion() {
        // для JPA
    }

    public ProjectVersion(UUID id, UUID projectId, int version, String payload, Instant createdAt) {
        super(id);
        this.projectId = projectId;
        this.version = version;
        this.payload = payload;
        this.createdAt = createdAt;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public int getVersion() {
        return version;
    }

    public String getPayload() {
        return payload;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
