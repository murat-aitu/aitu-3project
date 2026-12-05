package kz.astanait.incubator.project.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import kz.astanait.incubator.project.Direction;
import kz.astanait.incubator.project.Stage;

/**
 * Project из web/src/domain/types.ts плюс два поля бэкенда:
 * expertScore (финальный балл ментора или null) и effectiveScore (expertScore, если есть, иначе latestScore).
 */
public record ProjectResponse(
        UUID id,
        UUID ownerId,
        String title,
        Direction direction,
        Stage stage,
        String problem,
        String solution,
        String market,
        String businessModel,
        String competitors,
        List<TeamMemberDto> team,
        @Schema(description = "Растёт на 1 при каждом сохранении (история версий)")
        int version,
        Instant createdAt,
        Instant updatedAt,
        boolean openForInvestors,
        @Schema(description = "Последний итоговый балл ИИ, если экспертиза была")
        Integer latestScore,
        String school,
        @JsonInclude(JsonInclude.Include.ALWAYS)
        @Schema(description = "Финальный балл экспертного заключения ментора или null", nullable = true)
        Integer expertScore,
        @JsonInclude(JsonInclude.Include.ALWAYS)
        @Schema(description = "expertScore, если есть, иначе latestScore; null, если оценок нет", nullable = true)
        Integer effectiveScore) {
}
