package kz.astanait.incubator.evaluation.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import io.swagger.v3.oas.annotations.media.Schema;
import kz.astanait.incubator.evaluation.Evaluation;
import kz.astanait.incubator.evaluation.EvaluationStatus;

/**
 * Evaluation из web/src/domain/types.ts. Результат (totalScore, criteria, recommendations) есть только в DONE,
 * errorMessage только в FAILED. Сырой обмен с моделью наружу не отдаётся.
 */
public record EvaluationResponse(
        UUID id,
        UUID projectId,
        @Schema(description = "Версия проекта, на которой запущена оценка")
        int projectVersion,
        EvaluationStatus status,
        Instant createdAt,
        @Schema(description = "Итоговый балл 0-100: взвешенное среднее по критериям")
        Integer totalScore,
        List<CriterionScoreDto> criteria,
        List<String> recommendations,
        @Schema(description = "Модель; fallback-cache означает сохранённый результат при недоступности модели")
        String modelVersion,
        String promptVersion,
        @Schema(description = "ИИ-оценка всегда автоматическая; заключение ментора важнее")
        boolean automatic,
        String errorMessage) {

    public static EvaluationResponse from(Evaluation e) {
        boolean done = e.getStatus() == EvaluationStatus.DONE;
        return new EvaluationResponse(e.getId(), e.getProjectId(), e.getProjectVersion(), e.getStatus(),
                e.getCreatedAt(),
                done ? e.getTotalScore() : null,
                done ? e.getCriteria().stream().map(CriterionScoreDto::from).toList() : null,
                done ? e.getRecommendations() : null,
                e.getModelVersion(), e.getPromptVersion(), true,
                e.getStatus() == EvaluationStatus.FAILED ? e.getErrorMessage() : null);
    }
}
