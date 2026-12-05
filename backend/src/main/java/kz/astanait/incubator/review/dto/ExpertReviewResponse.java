package kz.astanait.incubator.review.dto;

import java.time.Instant;
import java.util.UUID;

import kz.astanait.incubator.review.ExpertReview;

/** ExpertReview из web/src/domain/types.ts. */
public record ExpertReviewResponse(
        UUID id,
        UUID projectId,
        UUID mentorId,
        String conclusion,
        int finalScore,
        Instant createdAt) {

    public static ExpertReviewResponse from(ExpertReview r) {
        return new ExpertReviewResponse(r.getId(), r.getProjectId(), r.getMentorId(), r.getConclusion(),
                r.getFinalScore(), r.getCreatedAt());
    }
}
