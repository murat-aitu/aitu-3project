package kz.astanait.incubator.llm;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.MissingNode;
import kz.astanait.incubator.pitch.PitchTemplate;
import kz.astanait.incubator.project.Stage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Заглушка модели для разработки и тестов (llm.provider=fake, по умолчанию). Без сети и ключей.
 * Ответ детерминирован: баллы зависят от длины полей проекта, поэтому доработка описания повышает оценку.
 */
@Component
@ConditionalOnProperty(name = "llm.provider", havingValue = "fake", matchIfMissing = true)
public class FakeLlmClient implements LlmClient {

    public static final String MODEL = "fake-llm";
    private static final Logger log = LoggerFactory.getLogger(FakeLlmClient.class);

    private final ObjectMapper json;
    private final Duration delay;

    public FakeLlmClient(ObjectMapper json, LlmProperties props) {
        this.json = json;
        this.delay = props.fake().delay();
        log.info("LLM: заглушка {} (задержка {}), внешние вызовы отключены", MODEL, delay);
    }

    @Override
    public String complete(String system, String user, LlmOptions options) {
        pause();
        JsonNode project = projectData(user);
        if (LlmOptions.EVALUATION.equals(options.operation())) {
            return evaluation(project);
        }
        if (LlmOptions.PITCH.equals(options.operation())) {
            return pitch(project);
        }
        throw new LlmException("заглушка модели не поддерживает операцию " + options.operation());
    }

    /** Питч по шаблону из полей проекта; на слайде «Команда» роли (имена подставляет бэкенд). */
    private String pitch(JsonNode p) {
        List<String> roles = new ArrayList<>();
        p.path("teamRoles").forEach(r -> roles.add(r.asText()));
        Stage stage;
        try {
            stage = Stage.valueOf(p.path("stage").asText("IDEA"));
        } catch (IllegalArgumentException e) {
            stage = Stage.IDEA;
        }
        PitchTemplate.Facts facts = new PitchTemplate.Facts(p.path("title").asText("Проект"), stage,
                p.path("problem").asText(""), p.path("solution").asText(""), p.path("market").asText(""),
                p.path("businessModel").asText(""), p.path("competitors").asText(""), roles);
        try {
            return json.writeValueAsString(Map.of("slides", PitchTemplate.build(facts)));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    @Override
    public String modelName() {
        return MODEL;
    }

    private String evaluation(JsonNode p) {
        int problem = len(p, "problem");
        int solution = len(p, "solution");
        int market = len(p, "market") + len(p, "businessModel");
        int competitors = len(p, "competitors");
        int team = p.path("teamSize").asInt(0);

        List<Map<String, Object>> criteria = new ArrayList<>();
        List<String> recs = new ArrayList<>();
        add(criteria, recs, "relevance", clamp(35 + problem / 6, 30, 92),
                "Проблема описана конкретно, понятно, кого она касается и почему важна.",
                "Проблема описана кратко: не хватает подтверждения масштаба (интервью, данные, цифры).",
                "Подтвердите проблему: проведите 10–15 интервью с целевой аудиторией и добавьте цифры в описание.");
        add(criteria, recs, "novelty", clamp(35 + solution / 7, 30, 88),
                "Решение описано подробно, видно отличие от привычных способов.",
                "Не раскрыто, чем решение отличается от существующих альтернатив.",
                "Сформулируйте в одном предложении, чем решение лучше существующих альтернатив.");
        add(criteria, recs, "market", clamp(30 + market / 8, 25, 90),
                "Сегмент и модель монетизации названы, их можно проверить.",
                "Размер рынка и источник выручки описаны недостаточно.",
                "Оцените размер рынка (TAM/SAM/SOM) и опишите, кто платит и сколько.");
        add(criteria, recs, "feasibility", clamp(40 + team * 8 + solution / 20, 30, 90),
                "Состав команды и описание решения позволяют сделать MVP.",
                "Неясно, хватит ли команды и ресурсов, чтобы сделать продукт.",
                "Распределите роли в команде и составьте план MVP на 4–6 недель.");
        add(criteria, recs, "competitors", competitors == 0 ? 25 : clamp(40 + competitors / 5, 35, 88),
                "Конкуренты названы, понятно позиционирование проекта.",
                "Конкуренты и альтернативы почти не описаны.",
                "Составьте таблицу из 3–5 конкурентов с ценами и ключевыми отличиями.");

        for (String extra : List.of(
                "Добавьте метрики, по которым будете проверять гипотезы на этапе валидации.",
                "Соберите обратную связь от первых пользователей прототипа.",
                "Подготовьте питч на 3 минуты и проверьте его на менторе.")) {
            if (recs.size() >= 3) {
                break;
            }
            recs.add(extra);
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("criteria", criteria);
        out.put("recommendations", recs);
        try {
            // Как настоящая модель, иногда оборачиваем JSON в блок кода: парсер должен это выдерживать.
            return "```json\n" + json.writerWithDefaultPrettyPrinter().writeValueAsString(out) + "\n```";
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    private static void add(List<Map<String, Object>> criteria, List<String> recs, String key, int score,
                            String good, String weak, String recommendation) {
        Map<String, Object> c = new LinkedHashMap<>();
        c.put("key", key);
        c.put("score", score);
        c.put("rationale", score >= 60 ? good : weak);
        criteria.add(c);
        if (score < 70) {
            recs.add(recommendation);
        }
    }

    private JsonNode projectData(String user) {
        int start = user.indexOf("<project>");
        int end = user.lastIndexOf("</project>");
        if (start < 0 || end <= start) {
            return MissingNode.getInstance();
        }
        try {
            return json.readTree(user.substring(start + "<project>".length(), end));
        } catch (JsonProcessingException e) {
            return MissingNode.getInstance();
        }
    }

    private static int len(JsonNode p, String field) {
        return p.path(field).asText("").strip().length();
    }

    private static int clamp(int value, int min, int max) {
        return Math.max(min, Math.min(max, value));
    }

    private void pause() {
        if (delay.isZero() || delay.isNegative()) {
            return;
        }
        try {
            Thread.sleep(delay);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new LlmException("обработка прервана");
        }
    }
}
