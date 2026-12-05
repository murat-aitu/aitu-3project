package kz.astanait.incubator.review;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import kz.astanait.incubator.common.BaseEntity;

/** Комментарий ментора или эксперта к проекту. */
@Entity
@Table(name = "comments")
public class Comment extends BaseEntity {

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "author_id", nullable = false, updatable = false)
    private UUID authorId;

    @Column(name = "body", nullable = false, updatable = false)
    private String text;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Comment() {
        // для JPA
    }

    public Comment(UUID id, UUID projectId, UUID authorId, String text, Instant createdAt) {
        super(id);
        this.projectId = projectId;
        this.authorId = authorId;
        this.text = text;
        this.createdAt = createdAt;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public UUID getAuthorId() {
        return authorId;
    }

    public String getText() {
        return text;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
