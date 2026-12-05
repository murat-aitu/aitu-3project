package kz.astanait.incubator.evaluation;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.llm.InvalidModelOutputException;
import kz.astanait.incubator.llm.ModelOutput;
import org.springframework.stereotype.Component;

/**
 * Разбирает и проверяет ответ модели: {"criteria":[{"key","score","rationale"}],"recommendations":[...]}.
 * Нужны все критерии методики ровно по одному разу, баллы 0-100, от 3 до 7 рекомендаций.
 */
@Component
public class EvaluationResultParser {

    static final int MIN_RECOMMENDATIONS = 3;
    static final int MAX_RECOMMENDATIONS = 7;
    private static final int TEXT_LIMIT = 2000;

    private final ObjectMapper json;
    private final List<CriterionKey> order;

    public EvaluationResultParser(ObjectMapper json, EvaluationProperties props) {
        this.json = json;
        this.order = props.order();
    }

    public ParsedEvaluation parse(String raw) {
        JsonNode root = readObject(raw);

        JsonNode criteriaNode = root.get("criteria");
        if (criteriaNode == null || !criteriaNode.isArray()) {
            throw new InvalidModelOutputException("нет массива criteria");
        }
        Map<CriterionKey, CriterionScore> byKey = new EnumMap<>(CriterionKey.class);
        for (JsonNode item : criteriaNode) {
            CriterionScore score = criterion(item);
            if (byKey.put(score.getKey(), score) != null) {
                throw new InvalidModelOutputException("критерий " + score.getKey().json() + " указан дважды");
            }
        }
        List<CriterionKey> missing = order.stream().filter(k -> !byKey.containsKey(k)).toList();
        if (!missing.isEmpty()) {
            throw new InvalidModelOutputException("нет оценок по критериям: "
                    + missing.stream().map(CriterionKey::json).collect(Collectors.joining(", ")));
        }

        JsonNode recsNode = root.get("recommendations");
        if (recsNode == null || !recsNode.isArray()) {
            throw new InvalidModelOutputException("нет массива recommendations");
        }
        List<String> recommendations = new ArrayList<>();
        for (JsonNode rec : recsNode) {
            if (!rec.isTextual() || rec.asText().isBlank()) {
                throw new InvalidModelOutputException("рекомендация должна быть непустой строкой");
            }
            recommendations.add(limit(rec.asText().strip()));
        }
        if (recommendations.size() < MIN_RECOMMENDATIONS || recommendations.size() > MAX_RECOMMENDATIONS) {
            throw new InvalidModelOutputException("рекомендаций должно быть от " + MIN_RECOMMENDATIONS + " до "
                    + MAX_RECOMMENDATIONS + ", получено " + recommendations.size());
        }

        List<CriterionScore> ordered = order.stream().map(byKey::get).toList();
        return new ParsedEvaluation(ordered, List.copyOf(recommendations));
    }

    private JsonNode readObject(String raw) {
        String candidate = ModelOutput.extractJsonObject(raw);
        try {
            JsonNode root = json.readTree(candidate);
            if (root == null || !root.isObject()) {
                throw new InvalidModelOutputException("ответ не является JSON-объектом");
            }
            return root;
        } catch (JsonProcessingException e) {
            throw new InvalidModelOutputException("ответ не является корректным JSON");
        }
    }

    private CriterionScore criterion(JsonNode item) {
        if (!item.isObject()) {
            throw new InvalidModelOutputException("элемент criteria должен быть объектом");
        }
        String keyText = item.path("key").asText(null);
        CriterionKey key = CriterionKey.fromJson(keyText)
                .orElseThrow(() -> new InvalidModelOutputException("неизвестный критерий '" + keyText + "'"));
        if (!order.contains(key)) {
            throw new InvalidModelOutputException("критерий " + key.json() + " не входит в методику");
        }
        JsonNode scoreNode = item.get("score");
        if (scoreNode == null || !scoreNode.isNumber()) {
            throw new InvalidModelOutputException("балл по " + key.json() + " должен быть числом");
        }
        double value = scoreNode.asDouble();
        if (value < 0 || value > 100) {
            throw new InvalidModelOutputException("балл по " + key.json() + " вне диапазона 0-100: " + scoreNode.asText());
        }
        JsonNode rationale = item.get("rationale");
        if (rationale == null || !rationale.isTextual() || rationale.asText().isBlank()) {
            throw new InvalidModelOutputException("нет обоснования по " + key.json());
        }
        return new CriterionScore(key, (int) Math.round(value), limit(rationale.asText().strip()));
    }

    private static String limit(String text) {
        return text.length() > TEXT_LIMIT ? text.substring(0, TEXT_LIMIT - 1) + "…" : text;
    }

    /** Проверенный результат: критерии в порядке методики. */
    public record ParsedEvaluation(List<CriterionScore> criteria, List<String> recommendations) {
    }
}
