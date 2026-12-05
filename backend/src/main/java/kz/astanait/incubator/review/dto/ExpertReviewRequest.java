package kz.astanait.incubator.review.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Экспертное заключение. Ментор берётся из токена: mentorId в теле (как в моке) игнорируется. */
public record ExpertReviewRequest(
        @NotBlank(message = "Напишите заключение")
        @Size(max = 10000, message = "Заключение не длиннее 10000 символов")
        String conclusion,
        @NotNull(message = "Укажите финальный балл")
        @Min(value = 0, message = "Балл от 0 до 100")
        @Max(value = 100, message = "Балл от 0 до 100")
        Integer finalScore) {
}
