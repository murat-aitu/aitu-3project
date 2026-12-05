package kz.astanait.incubator.review.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Новый комментарий. Автор берётся из токена: authorId в теле (как в моке) игнорируется. */
public record CommentRequest(
        @NotBlank(message = "Напишите текст комментария")
        @Size(max = 5000, message = "Комментарий не длиннее 5000 символов")
        String text) {
}
