package kz.astanait.incubator.analytics.dto;

import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import kz.astanait.incubator.project.Stage;

/** Цифры для панели руководства. В web/src/domain/types.ts типа нет; описан в docs/FRONTEND_INTEGRATION.md. */
public record AnalyticsSummary(
        @Schema(description = "Всего проектов")
        long totalProjects,
        @Schema(description = "Уникальные студенты: авторы проектов и участники команд с учётной записью")
        long uniqueStudents,
        @JsonInclude(JsonInclude.Include.ALWAYS)
        @Schema(description = "Средний effectiveScore по проектам с оценкой, 1 знак после запятой; null, если оценок нет",
                nullable = true)
        Double averageScore,
        @Schema(description = "Число проектов на каждой стадии (все 4 стадии, включая нулевые)")
        Map<Stage, Long> byStage,
        @Schema(description = "Число проектов по школам, по убыванию; без школы: «Не указана»")
        Map<String, Long> bySchool) {
}
