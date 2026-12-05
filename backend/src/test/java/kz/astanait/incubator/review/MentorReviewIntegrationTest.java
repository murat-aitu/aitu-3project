package kz.astanait.incubator.review;

import static kz.astanait.incubator.support.ApiTestSupport.MENTOR_1;
import static kz.astanait.incubator.support.ApiTestSupport.MENTOR_1_UUID;
import static kz.astanait.incubator.support.ApiTestSupport.MGMT_1;
import static kz.astanait.incubator.support.ApiTestSupport.P1_ID;
import static kz.astanait.incubator.support.ApiTestSupport.P2_ID;
import static kz.astanait.incubator.support.ApiTestSupport.P3_ID;
import static kz.astanait.incubator.support.ApiTestSupport.P4_ID;
import static kz.astanait.incubator.support.ApiTestSupport.P5_ID;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_2;
import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static kz.astanait.incubator.support.ApiTestSupport.read;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Кабинет ментора: очередь, заключение с приоритетом над ИИ-оценкой, комментарии, права. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
class MentorReviewIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    @Test
    void queueHasEvaluatedProjectsWithoutReview() throws Exception {
        String mentor = login(mvc, json, MENTOR_1);
        mvc.perform(get("/api/v1/mentor/queue").header("Authorization", bearer(mentor)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItems(P1_ID, P3_ID)))
                .andExpect(jsonPath("$[*].id", not(hasItem(P4_ID))))   // уже есть заключение
                .andExpect(jsonPath("$[*].id", not(hasItem(P2_ID))));  // ещё нет ИИ-оценки
    }

    @Test
    void reviewOverridesAiScoreAndDrivesShowcase() throws Exception {
        String mentor = login(mvc, json, MENTOR_1);

        // До заключения: балл проекта = ИИ-оценка (52), в витрине с minScore=90 его нет.
        showcase(mentor, 90).andExpect(jsonPath("$[*].id", not(hasItem(P5_ID))));

        JsonNode created = read(json, submitReview(mentor, P5_ID, "Сильная команда, нужен пилот.", 91)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.projectId").value(P5_ID))
                .andExpect(jsonPath("$.mentorId").value(MENTOR_1_UUID))
                .andExpect(jsonPath("$.finalScore").value(91))
                .andReturn());

        mvc.perform(get("/api/v1/projects/" + P5_ID).header("Authorization", bearer(mentor)))
                .andExpect(jsonPath("$.latestScore").value(52))
                .andExpect(jsonPath("$.expertScore").value(91))
                .andExpect(jsonPath("$.effectiveScore").value(91));
        showcase(mentor, 90).andExpect(jsonPath("$[*].id", hasItem(P5_ID)));
        mvc.perform(get("/api/v1/mentor/queue").header("Authorization", bearer(mentor)))
                .andExpect(jsonPath("$[*].id", not(hasItem(P5_ID))));

        // Автор проекта видит заключение; чужой студент — нет.
        String owner = login(mvc, json, STUDENT_2);
        mvc.perform(get("/api/v1/projects/" + P5_ID + "/expert-review").header("Authorization", bearer(owner)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.conclusion").value("Сильная команда, нужен пилот."));
        String stranger = login(mvc, json, STUDENT_1);
        mvc.perform(get("/api/v1/projects/" + P5_ID + "/expert-review").header("Authorization", bearer(stranger)))
                .andExpect(status().isForbidden());

        // Повторная отправка обновляет то же заключение.
        submitReview(mentor, P5_ID, "После пилота оценку снизил: нет платящих клиентов.", 60)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(created.get("id").asText()))
                .andExpect(jsonPath("$.createdAt").value(created.get("createdAt").asText()))
                .andExpect(jsonPath("$.finalScore").value(60));
        mvc.perform(get("/api/v1/projects/" + P5_ID).header("Authorization", bearer(owner)))
                .andExpect(jsonPath("$.effectiveScore").value(60));
        showcase(mentor, 90).andExpect(jsonPath("$[*].id", not(hasItem(P5_ID))));
    }

    @Test
    void seedReviewAndMissingReview() throws Exception {
        String management = login(mvc, json, MGMT_1);
        mvc.perform(get("/api/v1/projects/" + P4_ID + "/expert-review").header("Authorization", bearer(management)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.finalScore").value(88))
                .andExpect(jsonPath("$.createdAt").value("2026-12-02T12:00:00Z"));
        String owner = login(mvc, json, STUDENT_1);
        mvc.perform(get("/api/v1/projects/" + P1_ID + "/expert-review").header("Authorization", bearer(owner)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Экспертного заключения по проекту пока нет."));
    }

    @Test
    void reviewValidationAndPermissions() throws Exception {
        String mentor = login(mvc, json, MENTOR_1);
        submitReview(mentor, P3_ID, "", 120)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[*].field", hasItems("conclusion", "finalScore")));
        String student = login(mvc, json, STUDENT_2);
        submitReview(student, P3_ID, "Сам себе поставлю.", 100)
                .andExpect(status().isForbidden());
        String management = login(mvc, json, MGMT_1);
        submitReview(management, P3_ID, "Руководство не пишет заключения.", 50)
                .andExpect(status().isForbidden());
    }

    @Test
    void commentsCarryAuthorNameAndRespectRoles() throws Exception {
        String mentor = login(mvc, json, MENTOR_1);
        mvc.perform(post("/api/v1/projects/" + P1_ID + "/comments")
                        .header("Authorization", bearer(mentor))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Добавьте метрики удержания.\",\"authorId\":\"u-student-1\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorId").value(MENTOR_1_UUID))
                .andExpect(jsonPath("$.authorName").value("Ерлан Бекметов"))
                .andExpect(jsonPath("$.text").value("Добавьте метрики удержания."));

        String owner = login(mvc, json, STUDENT_1);
        JsonNode list = read(json, mvc.perform(get("/api/v1/projects/" + P1_ID + "/comments")
                        .header("Authorization", bearer(owner)))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(list.get(0).get("id").asText()).isEqualTo("00000000-0000-4000-8003-000000000001");
        assertThat(list.get(0).get("authorName").asText()).isEqualTo("Ерлан Бекметов");
        assertThat(list.get(list.size() - 1).get("text").asText()).isEqualTo("Добавьте метрики удержания.");

        mvc.perform(post("/api/v1/projects/" + P1_ID + "/comments")
                        .header("Authorization", bearer(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Студенты не комментируют.\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/projects/" + P1_ID + "/comments")
                        .header("Authorization", bearer(login(mvc, json, STUDENT_2))))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/projects/" + P1_ID + "/comments")
                        .header("Authorization", bearer(mentor))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("text"));
    }

    private ResultActions submitReview(String token, String projectId, String conclusion, int score)
            throws Exception {
        // mentorId в теле, как в старом моке, игнорируется: ментор берётся из токена.
        return mvc.perform(post("/api/v1/projects/" + projectId + "/expert-review")
                .header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "conclusion", conclusion, "finalScore", score, "mentorId", "u-student-1"))));
    }

    private ResultActions showcase(String token, int minScore) throws Exception {
        return mvc.perform(get("/api/v1/showcase").param("minScore", String.valueOf(minScore))
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk());
    }
}
