package kz.astanait.incubator.evaluation;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

/** Итоговый балл: взвешенное среднее баллов по критериям, округление до целого (половина вверх). */
@Component
public class ScoreCalculator {

    private final Map<CriterionKey, Integer> weights;

    public ScoreCalculator(EvaluationProperties props) {
        this.weights = props.weights();
    }

    public int total(List<CriterionScore> scores) {
        return weightedAverage(scores.stream()
                .collect(Collectors.toMap(CriterionScore::getKey, CriterionScore::getScore)), weights);
    }

    public static int weightedAverage(Map<CriterionKey, Integer> scores, Map<CriterionKey, Integer> weights) {
        if (weights.isEmpty()) {
            throw new IllegalArgumentException("Не заданы веса критериев");
        }
        long weighted = 0;
        long weightSum = 0;
        for (Map.Entry<CriterionKey, Integer> w : weights.entrySet()) {
            Integer score = scores.get(w.getKey());
            if (score == null) {
                throw new IllegalArgumentException("Нет балла по критерию " + w.getKey().json());
            }
            weighted += (long) score * w.getValue();
            weightSum += w.getValue();
        }
        return BigDecimal.valueOf(weighted)
                .divide(BigDecimal.valueOf(weightSum), 0, RoundingMode.HALF_UP)
                .intValueExact();
    }
}
