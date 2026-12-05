package kz.astanait.incubator.evaluation;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import kz.astanait.incubator.common.BaseEntity;

/**
 * ИИ-оценка проекта на конкретной версии. Хранит для аудита модель, версию промпта и сырой обмен
 * с моделью (rawRequest, rawResponse); эти поля наружу не отдаются.
 */
@Entity
@Table(name = "evaluations")
public class Evaluation extends BaseEntity {

    private static final int ERROR_MESSAGE_LIMIT = 1000;

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "project_version", nullable = false, updatable = false)
    private int projectVersion;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private EvaluationStatus status;

    @Column(name = "total_score")
    private Integer totalScore;

    @ElementCollection
    @CollectionTable(name = "evaluation_criteria", joinColumns = @JoinColumn(name = "evaluation_id"))
    @OrderColumn(name = "sort_order")
    private List<CriterionScore> criteria = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "evaluation_recommendations", joinColumns = @JoinColumn(name = "evaluation_id"))
    @OrderColumn(name = "sort_order")
    @Column(name = "recommendation", nullable = false, length = 2000)
    private List<String> recommendations = new ArrayList<>();

    @Column(name = "model_version", length = 100)
    private String modelVersion;

    @Column(name = "prompt_version", length = 100)
    private String promptVersion;

    @Column(name = "error_message", length = ERROR_MESSAGE_LIMIT)
    private String errorMessage;

    @Column(name = "raw_request")
    private String rawRequest;

    @Column(name = "raw_response")
    private String rawResponse;

    @Column(name = "seed", nullable = false, updatable = false)
    private boolean seed;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    protected Evaluation() {
        // для JPA
    }

    private Evaluation(UUID id, UUID projectId, int projectVersion, String promptVersion, boolean seed,
                       Instant createdAt) {
        super(id);
        this.projectId = projectId;
        this.projectVersion = projectVersion;
        this.status = EvaluationStatus.PENDING;
        this.promptVersion = promptVersion;
        this.seed = seed;
        this.createdAt = createdAt;
    }

    /** Новая оценка в очереди. */
    public static Evaluation pending(UUID id, UUID projectId, int projectVersion, String promptVersion,
                                     Instant now) {
        return new Evaluation(id, projectId, projectVersion, promptVersion, false, now);
    }

    /** Готовая оценка из демо-данных: служит и историей, и запасным результатом (fallback-cache). */
    public static Evaluation seedDone(UUID id, UUID projectId, int projectVersion, Instant createdAt,
                                      List<CriterionScore> criteria, List<String> recommendations, int totalScore,
                                      String modelVersion, String promptVersion) {
        Evaluation e = new Evaluation(id, projectId, projectVersion, promptVersion, true, createdAt);
        e.complete(criteria, recommendations, totalScore, modelVersion, null, null, createdAt);
        return e;
    }

    public boolean isPending() {
        return status == EvaluationStatus.PENDING;
    }

    public void complete(List<CriterionScore> scores, List<String> recs, int total, String model,
                         String request, String response, Instant now) {
        this.status = EvaluationStatus.DONE;
        this.criteria.clear();
        scores.forEach(s -> this.criteria.add(s.copy()));
        this.recommendations.clear();
        this.recommendations.addAll(recs);
        this.totalScore = total;
        this.modelVersion = model;
        this.rawRequest = request;
        this.rawResponse = response;
        this.errorMessage = null;
        this.completedAt = now;
    }

    public void fail(String message, String request, String response, Instant now) {
        this.status = EvaluationStatus.FAILED;
        this.errorMessage = message.length() > ERROR_MESSAGE_LIMIT
                ? message.substring(0, ERROR_MESSAGE_LIMIT - 1) + "…"
                : message;
        if (request != null) {
            this.rawRequest = request;
        }
        if (response != null) {
            this.rawResponse = response;
        }
        this.completedAt = now;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public int getProjectVersion() {
        return projectVersion;
    }

    public EvaluationStatus getStatus() {
        return status;
    }

    public Integer getTotalScore() {
        return totalScore;
    }

    public List<CriterionScore> getCriteria() {
        return List.copyOf(criteria);
    }

    public List<String> getRecommendations() {
        return List.copyOf(recommendations);
    }

    public String getModelVersion() {
        return modelVersion;
    }

    public String getPromptVersion() {
        return promptVersion;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public String getRawRequest() {
        return rawRequest;
    }

    public String getRawResponse() {
        return rawResponse;
    }

    public boolean isSeed() {
        return seed;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }
}
