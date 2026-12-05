package kz.astanait.incubator.review.dto;

import java.time.Instant;
import java.util.UUID;

import io.swagger.v3.oas.annotations.media.Schema;
import kz.astanait.incubator.review.Comment;

/** Comment из web/src/domain/types.ts плюс authorName. */
public record CommentResponse(
        UUID id,
        UUID projectId,
        UUID authorId,
        @Schema(description = "ФИО автора комментария")
        String authorName,
        String text,
        Instant createdAt) {

    public static CommentResponse from(Comment c, String authorName) {
        return new CommentResponse(c.getId(), c.getProjectId(), c.getAuthorId(), authorName, c.getText(),
                c.getCreatedAt());
    }
}
