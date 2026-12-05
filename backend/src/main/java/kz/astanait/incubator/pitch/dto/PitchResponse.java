package kz.astanait.incubator.pitch.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import io.swagger.v3.oas.annotations.media.Schema;
import kz.astanait.incubator.pitch.Pitch;
import kz.astanait.incubator.pitch.PitchStatus;
import kz.astanait.incubator.pitch.Slide;

/**
 * Питч проекта. В web/src/domain/types.ts типа нет; форма повторяет Evaluation: статус, версия проекта,
 * результат (slides) только в DONE, errorMessage только в FAILED. Файл: GET /projects/{id}/pitch/file.
 */
public record PitchResponse(
        UUID id,
        UUID projectId,
        @Schema(description = "Версия проекта, по которой сделан питч")
        int projectVersion,
        PitchStatus status,
        @Schema(description = "Когда запущена текущая генерация")
        Instant createdAt,
        Instant updatedAt,
        List<Slide> slides,
        @Schema(description = "Модель; fallback-template означает шаблон из полей проекта без модели")
        String modelVersion,
        String promptVersion,
        @Schema(description = "Питч сгенерирован автоматически и требует проверки")
        boolean automatic,
        String errorMessage) {

    public static PitchResponse from(Pitch p, List<Slide> slides) {
        boolean done = p.getStatus() == PitchStatus.DONE;
        return new PitchResponse(p.getId(), p.getProjectId(), p.getProjectVersion(), p.getStatus(), p.getCreatedAt(),
                p.getUpdatedAt(), done ? slides : null, p.getModelVersion(), p.getPromptVersion(), true,
                p.getStatus() == PitchStatus.FAILED ? p.getErrorMessage() : null);
    }
}
