package kz.astanait.incubator.evaluation;

import static kz.astanait.incubator.evaluation.CriterionKey.COMPETITORS;
import static kz.astanait.incubator.evaluation.CriterionKey.FEASIBILITY;
import static kz.astanait.incubator.evaluation.CriterionKey.MARKET;
import static kz.astanait.incubator.evaluation.CriterionKey.NOVELTY;
import static kz.astanait.incubator.evaluation.CriterionKey.RELEVANCE;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

class ScoreCalculatorTest {

    private final ScoreCalculator calculator = new ScoreCalculator(TestMethodology.props());

    @Test
    void totalIsWeightedAverageWithConfiguredWeights() {
        // 80*25 + 70*20 + 60*20 + 50*20 + 40*15 = 6200; 6200 / 100 = 62
        int total = calculator.total(List.of(
                new CriterionScore(RELEVANCE, 80, "-"),
                new CriterionScore(NOVELTY, 70, "-"),
                new CriterionScore(MARKET, 60, "-"),
                new CriterionScore(FEASIBILITY, 50, "-"),
                new CriterionScore(COMPETITORS, 40, "-")));
        assertThat(total).isEqualTo(62);
    }

    @Test
    void matchesSeedEvaluationOfP4() {
        int total = calculator.total(List.of(
                new CriterionScore(RELEVANCE, 88, "-"),
                new CriterionScore(NOVELTY, 82, "-"),
                new CriterionScore(MARKET, 85, "-"),
                new CriterionScore(FEASIBILITY, 90, "-"),
                new CriterionScore(COMPETITORS, 84, "-")));
        assertThat(total).isEqualTo(86);
    }

    @Test
    void roundsHalfUpAndBelowHalfDown() {
        assertThat(ScoreCalculator.weightedAverage(Map.of(RELEVANCE, 70, NOVELTY, 71),
                Map.of(RELEVANCE, 1, NOVELTY, 1))).isEqualTo(71); // 70.5
        assertThat(ScoreCalculator.weightedAverage(Map.of(RELEVANCE, 70, NOVELTY, 71),
                Map.of(RELEVANCE, 2, NOVELTY, 1))).isEqualTo(70); // 70.33
        assertThat(ScoreCalculator.weightedAverage(Map.of(RELEVANCE, 70, NOVELTY, 71),
                Map.of(RELEVANCE, 1, NOVELTY, 2))).isEqualTo(71); // 70.67
    }

    @Test
    void extremesStayInRange() {
        Map<CriterionKey, Integer> weights = TestMethodology.props().weights();
        assertThat(ScoreCalculator.weightedAverage(Map.of(RELEVANCE, 0, NOVELTY, 0, MARKET, 0, FEASIBILITY, 0,
                COMPETITORS, 0), weights)).isZero();
        assertThat(ScoreCalculator.weightedAverage(Map.of(RELEVANCE, 100, NOVELTY, 100, MARKET, 100,
                FEASIBILITY, 100, COMPETITORS, 100), weights)).isEqualTo(100);
    }

    @Test
    void missingCriterionIsRejected() {
        assertThatThrownBy(() -> calculator.total(List.of(new CriterionScore(RELEVANCE, 80, "-"))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("novelty");
    }

    @Test
    void methodologyRequiresAllCriteriaOnce() {
        assertThatThrownBy(() -> new EvaluationProperties("expert-v1", false, List.of(
                new EvaluationProperties.Criterion(RELEVANCE, "Актуальность", 50, null))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("не заданы критерии");
        assertThatThrownBy(() -> new EvaluationProperties("expert-v1", false, List.of(
                new EvaluationProperties.Criterion(RELEVANCE, "Актуальность", 0, null))))
                .hasMessageContaining("больше 0");
    }
}
