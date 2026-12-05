package kz.astanait.incubator.evaluation.dto;

import kz.astanait.incubator.evaluation.CriterionKey;
import kz.astanait.incubator.evaluation.CriterionScore;

/** CriterionScore из web/src/domain/types.ts. */
public record CriterionScoreDto(CriterionKey key, int score, String rationale) {

    public static CriterionScoreDto from(CriterionScore s) {
        return new CriterionScoreDto(s.getKey(), s.getScore(), s.getRationale());
    }
}
