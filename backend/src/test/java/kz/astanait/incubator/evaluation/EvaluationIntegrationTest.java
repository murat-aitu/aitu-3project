package kz.astanait.incubator.evaluation;

import static kz.astanait.incubator.support.ApiTestSupport.MENTOR_1;
import static kz.astanait.incubator.support.ApiTestSupport.P1_ID;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_2;
import static kz.astanait.incubator.support.ApiTestSupport.awaitEvaluation;
import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.createProject;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static kz.astanait.incubator.support.ApiTestSupport.read;
import static kz.astanait.incubator.support.ApiTestSupport.startEvaluation;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.llm.FakeLlmClient;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** ИИ-экспертиза на заглушке модели (FakeLlmClient): полный сценарий студента, история, права. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
class EvaluationIntegrationTest {

    private static final String E1_ID = "00000000-0000-4000-8002-000000000001";
    private static final String E2_ID = "00000000-0000-4000-8002-000000000002";
    private static final String E3_ID = "00000000-0000-4000-8002-000000000003";

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    EvaluationRepository evaluations;

    @Test
    void createEditEvaluateAndReadHistory() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        String projectId = createProject(mvc, json, token, "StudyPlanner");

        mvc.perform(put("/api/v1/projects/" + projectId)
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"competitors\":\"Notion, Google Calendar и бумажные планеры.\"}"))
                .andExpect(jsonPath("$.version").value(2));

        JsonNode started = read(json, mvc.perform(post("/api/v1/projects/" + projectId + "/evaluations")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isAccepted())
                .andExpect(header().string("Location", org.hamcrest.Matchers.startsWith("/api/v1/evaluations/")))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.projectVersion").value(2))
                .andExpect(jsonPath("$.automatic").value(true))
                .andExpect(jsonPath("$.promptVersion").value("expert-v1"))
                .andExpect(jsonPath("$.totalScore").doesNotExist())
                .andExpect(jsonPath("$.criteria").doesNotExist())
                .andReturn());
        String evaluationId = started.get("id").asText();

        JsonNode done = awaitEvaluation(mvc, json, token, evaluationId);
        assertThat(done.get("status").asText()).isEqualTo("DONE");
        assertThat(done.get("modelVersion").asText()).isEqualTo(FakeLlmClient.MODEL);
        assertThat(done.get("automatic").asBoolean()).isTrue();
        assertThat(done.get("criteria")).hasSize(5);
        assertThat(done.get("criteria").get(0).get("key").asText()).isEqualTo("relevance");
        assertThat(done.get("criteria").get(4).get("key").asText()).isEqualTo("competitors");
        assertThat(done.get("recommendations").size()).isBetween(3, 7);
        assertThat(done.has("errorMessage")).isFalse();
        assertThat(done.has("rawRequest")).isFalse();
        assertThat(done.has("rawResponse")).isFalse();
        int total = done.get("totalScore").asInt();
        assertThat(total).isBetween(0, 100);

        // Итог попадает в проект, номер версии проекта не меняется.
        mvc.perform(get("/api/v1/projects/" + projectId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.latestScore").value(total))
                .andExpect(jsonPath("$.effectiveScore").value(total))
                .andExpect(jsonPath("$.version").value(2));

        // Для аудита сохранены промпт с данными проекта нужной версии и ответ модели.
        Evaluation stored = evaluations.findById(UUID.fromString(evaluationId)).orElseThrow();
        assertThat(stored.getRawRequest()).contains("<project>").contains("StudyPlanner")
                .contains("Notion, Google Calendar").contains("expert-v1");
        assertThat(stored.getRawResponse()).contains("\"criteria\"");

        // Доработка и повторная оценка: история хранит обе версии, новые сверху.
        mvc.perform(put("/api/v1/projects/" + projectId)
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"businessModel\":\"Подписка 990 тенге в месяц, бесплатный базовый тариф.\"}"))
                .andExpect(jsonPath("$.version").value(3));
        String second = startEvaluation(mvc, json, token, projectId);
        assertThat(awaitEvaluation(mvc, json, token, second).get("status").asText()).isEqualTo("DONE");

        mvc.perform(get("/api/v1/projects/" + projectId + "/evaluations").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(second))
                .andExpect(jsonPath("$[0].projectVersion").value(3))
                .andExpect(jsonPath("$[1].id").value(evaluationId))
                .andExpect(jsonPath("$[1].projectVersion").value(2));
    }

    @Test
    void seedHistoryIsNewestFirst() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        mvc.perform(get("/api/v1/projects/" + P1_ID + "/evaluations").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(E3_ID))
                .andExpect(jsonPath("$[0].totalScore").value(78))
                .andExpect(jsonPath("$[0].projectVersion").value(3))
                .andExpect(jsonPath("$[1].id").value(E2_ID))
                .andExpect(jsonPath("$[2].id").value(E1_ID))
                .andExpect(jsonPath("$[2].totalScore").value(58))
                .andExpect(jsonPath("$[2].criteria[0].key").value("relevance"))
                .andExpect(jsonPath("$[2].createdAt").value("2026-11-12T10:00:00Z"));
    }

    @Test
    void foreignStudentCannotEvaluateOrReadEvaluations() throws Exception {
        String other = login(mvc, json, STUDENT_2);
        mvc.perform(post("/api/v1/projects/" + P1_ID + "/evaluations").header("Authorization", bearer(other)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Изменять проект и запускать по нему ИИ может только его автор."));
        mvc.perform(get("/api/v1/projects/" + P1_ID + "/evaluations").header("Authorization", bearer(other)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/evaluations/" + E1_ID).header("Authorization", bearer(other)))
                .andExpect(status().isForbidden());
    }

    @Test
    void mentorReadsEvaluationsButCannotStartThem() throws Exception {
        String mentor = login(mvc, json, MENTOR_1);
        mvc.perform(get("/api/v1/projects/" + P1_ID + "/evaluations").header("Authorization", bearer(mentor)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));
        mvc.perform(get("/api/v1/evaluations/" + E2_ID).header("Authorization", bearer(mentor)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalScore").value(69));
        mvc.perform(post("/api/v1/projects/" + P1_ID + "/evaluations").header("Authorization", bearer(mentor)))
                .andExpect(status().isForbidden());
    }

    @Test
    void unknownEvaluationIs404() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        mvc.perform(get("/api/v1/evaluations/" + UUID.randomUUID()).header("Authorization", bearer(token)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Оценка не найдена."));
    }
}
