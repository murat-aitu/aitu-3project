package kz.astanait.incubator.review;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import kz.astanait.incubator.common.BaseEntity;

/** Экспертное заключение ментора. Одно на проект; имеет приоритет над ИИ-оценкой. */
@Entity
@Table(name = "expert_reviews")
public class ExpertReview extends BaseEntity {

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "mentor_id", nullable = false)
    private UUID mentorId;

    @Column(name = "conclusion", nullable = false)
    private String conclusion;

    @Column(name = "final_score", nullable = false)
    private int finalScore;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ExpertReview() {
        // для JPA
    }

    public ExpertReview(UUID id, UUID projectId, UUID mentorId, String conclusion, int finalScore,
                        Instant createdAt) {
        super(id);
        this.projectId = projectId;
        this.mentorId = mentorId;
        this.conclusion = conclusion;
        this.finalScore = finalScore;
        this.createdAt = createdAt;
        this.updatedAt = createdAt;
    }

    /** Повторная отправка заключения: обновляет текст, балл и автора. */
    public void revise(UUID mentorId, String conclusion, int finalScore, Instant now) {
        this.mentorId = mentorId;
        this.conclusion = conclusion;
        this.finalScore = finalScore;
        this.updatedAt = now;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public UUID getMentorId() {
        return mentorId;
    }

    public String getConclusion() {
        return conclusion;
    }

    public int getFinalScore() {
        return finalScore;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
