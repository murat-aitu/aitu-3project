package kz.astanait.incubator.evaluation;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

/** Балл и обоснование по одному критерию (таблица evaluation_criteria). */
@Embeddable
public class CriterionScore {

    @Enumerated(EnumType.STRING)
    @Column(name = "criterion_key", nullable = false, length = 30)
    private CriterionKey key;

    @Column(name = "score", nullable = false)
    private int score;

    @Column(name = "rationale", nullable = false, length = 2000)
    private String rationale;

    protected CriterionScore() {
        // для JPA
    }

    public CriterionScore(CriterionKey key, int score, String rationale) {
        this.key = key;
        this.score = score;
        this.rationale = rationale;
    }

    public CriterionScore copy() {
        return new CriterionScore(key, score, rationale);
    }

    public CriterionKey getKey() {
        return key;
    }

    public int getScore() {
        return score;
    }

    public String getRationale() {
        return rationale;
    }
}
