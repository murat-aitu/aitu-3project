package kz.astanait.incubator.evaluation;

import static kz.astanait.incubator.evaluation.TestMethodology.validOutput;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.evaluation.EvaluationResultParser.ParsedEvaluation;
import kz.astanait.incubator.llm.InvalidModelOutputException;
import org.junit.jupiter.api.Test;

class EvaluationResultParserTest {

    private final EvaluationResultParser parser = new EvaluationResultParser(new ObjectMapper(), TestMethodology.props());

    @Test
    void parsesValidJson() {
        ParsedEvaluation parsed = parser.parse(validOutput(80, 70, 60, 50, 40));

        assertThat(parsed.criteria()).extracting(CriterionScore::getKey).containsExactly(
                CriterionKey.RELEVANCE, CriterionKey.NOVELTY, CriterionKey.MARKET, CriterionKey.FEASIBILITY,
                CriterionKey.COMPETITORS);
        assertThat(parsed.criteria()).extracting(CriterionScore::getScore).containsExactly(80, 70, 60, 50, 40);
        assertThat(parsed.criteria().get(0).getRationale()).isEqualTo("Проблема подтверждена интервью.");
        assertThat(parsed.recommendations()).hasSize(3).first().isEqualTo("Проведите интервью.");
    }

    @Test
    void parsesJsonInsideCodeFenceWithSurroundingText() {
        String raw = "Вот результат экспертизы:\n```json\n" + validOutput(81, 72, 63, 54, 45) + "```\nУдачи команде!";
        assertThat(parser.parse(raw).criteria()).extracting(CriterionScore::getScore)
                .containsExactly(81, 72, 63, 54, 45);
    }

    @Test
    void returnsCriteriaInMethodologyOrderWhateverTheModelOrder() {
        String raw = """
                {"criteria":[
                  {"key":"competitors","score":40,"rationale":"к"},
                  {"key":"feasibility","score":50,"rationale":"р"},
                  {"key":"market","score":60,"rationale":"м"},
                  {"key":"novelty","score":70,"rationale":"н"},
                  {"key":"relevance","score":80,"rationale":"а"}],
                 "recommendations":["a","b","c"]}""";
        assertThat(parser.parse(raw).criteria()).extracting(CriterionScore::getScore)
                .containsExactly(80, 70, 60, 50, 40);
    }

    @Test
    void rejectsGarbage() {
        assertThatThrownBy(() -> parser.parse("Извините, я не могу оценить этот проект."))
                .isInstanceOf(InvalidModelOutputException.class)
                .hasMessageContaining("нет JSON");
        assertThatThrownBy(() -> parser.parse("{\"criteria\": [ {\"key\": "))
                .isInstanceOf(InvalidModelOutputException.class);
        assertThatThrownBy(() -> parser.parse("  "))
                .isInstanceOf(InvalidModelOutputException.class);
    }

    @Test
    void rejectsIncompleteCriteria() {
        String raw = """
                {"criteria":[
                  {"key":"relevance","score":80,"rationale":"а"},
                  {"key":"novelty","score":70,"rationale":"н"}],
                 "recommendations":["a","b","c"]}""";
        assertThatThrownBy(() -> parser.parse(raw))
                .isInstanceOf(InvalidModelOutputException.class)
                .hasMessageContaining("market, feasibility, competitors");
    }

    @Test
    void rejectsScoresOutOfRangeOrNotNumbers() {
        assertThatThrownBy(() -> parser.parse(validOutput(101, 70, 60, 50, 40)))
                .isInstanceOf(InvalidModelOutputException.class)
                .hasMessageContaining("вне диапазона");
        assertThatThrownBy(() -> parser.parse(validOutput(80, -1, 60, 50, 40)))
                .isInstanceOf(InvalidModelOutputException.class)
                .hasMessageContaining("вне диапазона");
        String textScore = validOutput(80, 70, 60, 50, 40).replace("\"score\":80", "\"score\":\"80\"");
        assertThatThrownBy(() -> parser.parse(textScore))
                .isInstanceOf(InvalidModelOutputException.class)
                .hasMessageContaining("должен быть числом");
    }

    @Test
    void rejectsDuplicateAndUnknownCriteria() {
        String duplicate = validOutput(80, 70, 60, 50, 40).replace("\"key\":\"novelty\"", "\"key\":\"relevance\"");
        assertThatThrownBy(() -> parser.parse(duplicate)).hasMessageContaining("указан дважды");
        String unknown = validOutput(80, 70, 60, 50, 40).replace("\"key\":\"novelty\"", "\"key\":\"team\"");
        assertThatThrownBy(() -> parser.parse(unknown)).hasMessageContaining("неизвестный критерий 'team'");
    }

    @Test
    void requiresThreeToSevenRecommendationsAndRationale() {
        String two = validOutput(80, 70, 60, 50, 40).replace(",\"Сделайте прототип.\"", "");
        assertThatThrownBy(() -> parser.parse(two)).hasMessageContaining("получено 2");
        String eight = validOutput(80, 70, 60, 50, 40)
                .replace("\"Сделайте прототип.\"", "\"3\",\"4\",\"5\",\"6\",\"7\",\"8\"");
        assertThatThrownBy(() -> parser.parse(eight)).hasMessageContaining("получено 8");
        String noRationale = validOutput(80, 70, 60, 50, 40)
                .replace("\"Сегмент назван.\"", "\"  \"");
        assertThatThrownBy(() -> parser.parse(noRationale)).hasMessageContaining("нет обоснования по market");
    }
}
