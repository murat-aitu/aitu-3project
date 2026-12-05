package kz.astanait.incubator.project;

import static kz.astanait.incubator.support.ApiTestSupport.MENTOR_1;
import static kz.astanait.incubator.support.ApiTestSupport.P1_ID;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_2;
import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static kz.astanait.incubator.support.ApiTestSupport.read;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
class ProjectIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    ProjectVersionRepository versions;

    @Test
    void createUpdateAndVersionHistory() throws Exception {
        String token = login(mvc, json, STUDENT_1);

        // ownerId из тела (как в старом моке) игнорируется: владелец берётся из токена.
        JsonNode created = read(json, mvc.perform(post("/api/v1/projects")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(newProject("someone-else"))))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.ownerId").value("00000000-0000-4000-8000-000000000001"))
                .andExpect(jsonPath("$.stage").value("IDEA"))
                .andExpect(jsonPath("$.school").value("Школа IT"))
                .andExpect(jsonPath("$.latestScore").doesNotExist())
                .andExpect(jsonPath("$.expertScore").value(nullValue()))
                .andExpect(jsonPath("$.effectiveScore").value(nullValue()))
                .andExpect(jsonPath("$.team[0].fullName").value("Алия Нурланова"))
                .andReturn());
        String id = created.get("id").asText();

        mvc.perform(put("/api/v1/projects/" + id)
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"competitors\":\"Три конкурента с ценами и сравнением функций.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2))
                .andExpect(jsonPath("$.competitors").value("Три конкурента с ценами и сравнением функций."))
                .andExpect(jsonPath("$.title").value("Карьерный навигатор для первокурсников"));

        mvc.perform(put("/api/v1/projects/" + id)
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stage\":\"VALIDATION\"}"))
                .andExpect(jsonPath("$.version").value(3))
                .andExpect(jsonPath("$.stage").value("VALIDATION"));

        assertThat(versions.findByProjectIdOrderByVersionAsc(UUID.fromString(id)))
                .extracting(ProjectVersion::getVersion)
                .containsExactly(1, 2, 3);

        mvc.perform(get("/api/v1/projects").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem(id)))
                .andExpect(jsonPath("$[*].id", hasItem(P1_ID)));
    }

    @Test
    void seedProjectHasScoresAndTeam() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        mvc.perform(get("/api/v1/projects/" + P1_ID).header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("StudyBuddy: ИИ-помощник для подготовки к экзаменам"))
                .andExpect(jsonPath("$.version").value(3))
                .andExpect(jsonPath("$.latestScore").value(78))
                .andExpect(jsonPath("$.effectiveScore").value(78))
                .andExpect(jsonPath("$.createdAt").value("2026-11-10T09:00:00Z"))
                .andExpect(jsonPath("$.team[1].fullName").value("Арман Касымов"))
                .andExpect(jsonPath("$.team[1].userId").doesNotExist());
    }

    @Test
    void studentCannotReadOrChangeForeignProject() throws Exception {
        String other = login(mvc, json, STUDENT_2);
        mvc.perform(get("/api/v1/projects/" + P1_ID).header("Authorization", bearer(other)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Это чужой проект: его видят только автор, менторы и сотрудники."));
        mvc.perform(put("/api/v1/projects/" + P1_ID)
                        .header("Authorization", bearer(other))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Чужое\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void mentorReadsAnyProjectButCannotEditOrCreate() throws Exception {
        String mentor = login(mvc, json, MENTOR_1);
        mvc.perform(get("/api/v1/projects/" + P1_ID).header("Authorization", bearer(mentor)))
                .andExpect(status().isOk());
        mvc.perform(put("/api/v1/projects/" + P1_ID)
                        .header("Authorization", bearer(mentor))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Правка ментора\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/projects")
                        .header("Authorization", bearer(mentor))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(newProject(null))))
                .andExpect(status().isForbidden());
    }

    @Test
    void validationErrorsListFields() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        mvc.perform(post("/api/v1/projects")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"\",\"problem\":\"коротко\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Ошибка валидации"))
                .andExpect(jsonPath("$.errors[*].field", hasItem("title")))
                .andExpect(jsonPath("$.errors[*].field", hasItem("direction")))
                .andExpect(jsonPath("$.errors[*].field", hasItem("problem")))
                .andExpect(jsonPath("$.errors[*].message", hasItem("Выберите направление")));
    }

    @Test
    void unknownAndMalformedIds() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        mvc.perform(get("/api/v1/projects/" + UUID.randomUUID()).header("Authorization", bearer(token)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Проект не найден."));
        mvc.perform(get("/api/v1/projects/p-1").header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Некорректный идентификатор 'p-1': ожидается UUID."));
    }

    static Map<String, Object> newProject(String ownerId) {
        Map<String, Object> body = new java.util.HashMap<>();
        if (ownerId != null) {
            body.put("ownerId", ownerId);
        }
        body.put("title", "Карьерный навигатор для первокурсников");
        body.put("direction", "EDUCATION");
        body.put("problem", "Первокурсники не понимают, какие навыки нужны для стажировок.");
        body.put("solution", "Сервис сопоставляет курсы с требованиями вакансий и строит план.");
        body.put("market", "Первокурсники вузов Казахстана, около 150 тысяч в год.");
        body.put("businessModel", "Партнёрские пакеты для работодателей.");
        body.put("competitors", "");
        body.put("team", List.of(Map.of("userId", "00000000-0000-4000-8000-000000000001",
                "fullName", "Алия Нурланова", "roleInTeam", "Лидер")));
        body.put("openForInvestors", false);
        return body;
    }
}
