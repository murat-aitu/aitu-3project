package kz.astanait.incubator.evaluation;

import java.util.List;

/** Методика как в application.yml (веса 25/20/20/20/15) и типовые ответы модели для тестов. */
public final class TestMethodology {

    private TestMethodology() {
    }

    public static EvaluationProperties props() {
        return new EvaluationProperties("expert-v1", false, List.of(
                new EvaluationProperties.Criterion(CriterionKey.RELEVANCE, "Актуальность проблемы", 25, "Описание"),
                new EvaluationProperties.Criterion(CriterionKey.NOVELTY, "Новизна решения", 20, "Описание"),
                new EvaluationProperties.Criterion(CriterionKey.MARKET, "Рынок и бизнес-модель", 20, "Описание"),
                new EvaluationProperties.Criterion(CriterionKey.FEASIBILITY, "Техническая реализуемость", 20, "Описание"),
                new EvaluationProperties.Criterion(CriterionKey.COMPETITORS, "Анализ конкурентов", 15, "Описание")));
    }

    /** Корректный ответ модели: баллы по порядку relevance, novelty, market, feasibility, competitors. */
    public static String validOutput(int relevance, int novelty, int market, int feasibility, int competitors) {
        return """
                {"criteria":[
                  {"key":"relevance","score":%d,"rationale":"Проблема подтверждена интервью."},
                  {"key":"novelty","score":%d,"rationale":"Есть отличие от аналогов."},
                  {"key":"market","score":%d,"rationale":"Сегмент назван."},
                  {"key":"feasibility","score":%d,"rationale":"Команда справится."},
                  {"key":"competitors","score":%d,"rationale":"Конкуренты перечислены."}
                ],
                "recommendations":["Проведите интервью.","Посчитайте рынок.","Сделайте прототип."]}
                """.formatted(relevance, novelty, market, feasibility, competitors);
    }
}
