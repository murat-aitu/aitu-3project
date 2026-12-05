package kz.astanait.incubator.evaluation;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * evaluation.*: методика экспертизы. Критерии, их названия, описания и веса задаются в application.yml
 * (согласуются с подразделением коммерциализации), а не в коде. Ключи фиксированы контрактом CriterionKey.
 *
 * @param promptVersion   имя файла промпта в resources/prompts без расширения
 * @param fallbackOnError при недоступности модели выдать сохранённую демо-оценку проекта (для показа)
 */
@ConfigurationProperties("evaluation")
public record EvaluationProperties(String promptVersion, boolean fallbackOnError, List<Criterion> criteria) {

    public EvaluationProperties {
        promptVersion = promptVersion == null || promptVersion.isBlank() ? "expert-v1" : promptVersion.trim();
        criteria = criteria == null ? List.of() : List.copyOf(criteria);
        Set<CriterionKey> seen = EnumSet.noneOf(CriterionKey.class);
        for (Criterion c : criteria) {
            if (c.key() == null) {
                throw new IllegalArgumentException("evaluation.criteria: у критерия не задан key");
            }
            if (!seen.add(c.key())) {
                throw new IllegalArgumentException("evaluation.criteria: критерий " + c.key().json() + " указан дважды");
            }
            if (c.weight() <= 0) {
                throw new IllegalArgumentException("evaluation.criteria: вес " + c.key().json() + " должен быть больше 0");
            }
            if (c.title() == null || c.title().isBlank()) {
                throw new IllegalArgumentException("evaluation.criteria: у " + c.key().json() + " нет title");
            }
        }
        Set<CriterionKey> missing = EnumSet.allOf(CriterionKey.class);
        missing.removeAll(seen);
        if (!missing.isEmpty()) {
            throw new IllegalArgumentException("evaluation.criteria: не заданы критерии "
                    + missing.stream().map(CriterionKey::json).collect(Collectors.joining(", ")));
        }
    }

    /** Веса в порядке enum CriterionKey (EnumMap: порядок обхода детерминирован). */
    public Map<CriterionKey, Integer> weights() {
        Map<CriterionKey, Integer> weights = new EnumMap<>(CriterionKey.class);
        criteria.forEach(c -> weights.put(c.key(), c.weight()));
        return weights;
    }

    public List<CriterionKey> order() {
        return criteria.stream().map(Criterion::key).toList();
    }

    /**
     * @param weight относительный вес в итоговом балле (нормируется на сумму весов)
     */
    public record Criterion(CriterionKey key, String title, int weight, String description) {
    }
}
