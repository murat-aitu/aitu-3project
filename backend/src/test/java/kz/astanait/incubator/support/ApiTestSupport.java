package kz.astanait.incubator.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/** Общие помощники интеграционных тестов: вход, JSON, Bearer. */
public final class ApiTestSupport {

    public static final String STUDENT_1 = "u-student-1";
    public static final String STUDENT_2 = "u-student-2";
    public static final String MENTOR_1 = "u-mentor-1";
    public static final String MGMT_1 = "u-mgmt-1";

    public static final String P1_ID = "00000000-0000-4000-8001-000000000001";
    public static final String P2_ID = "00000000-0000-4000-8001-000000000002";
    public static final String P4_ID = "00000000-0000-4000-8001-000000000004";
    public static final String P5_ID = "00000000-0000-4000-8001-000000000005";
    public static final String MENTOR_1_UUID = "00000000-0000-4000-8000-000000000011";
    public static final String P3_ID = "00000000-0000-4000-8001-000000000003";

    private ApiTestSupport() {
    }

    /** Демо-вход по демо-id пользователя; возвращает JWT. */
    public static String login(MockMvc mvc, ObjectMapper json, String demoUserId) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/demo-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("userId", demoUserId))))
                .andExpect(status().isOk())
                .andReturn();
        return read(json, result).get("token").asText();
    }

    public static String bearer(String token) {
        return "Bearer " + token;
    }

    /** Создаёт проект от имени владельца токена и возвращает его id. */
    public static String createProject(MockMvc mvc, ObjectMapper json, String token, String title) throws Exception {
        Map<String, Object> body = Map.of(
                "title", title,
                "direction", "AI",
                "problem", "Студенты тратят часы на поиск материалов к экзаменам по разным чатам.",
                "solution", "Бот собирает конспекты и строит план повторения по расписанию сессии.",
                "market", "Студенты вузов Казахстана, около 600 тысяч человек.",
                "team", List.of(Map.of("fullName", "Алия Нурланова", "roleInTeam", "Лидер")));
        MvcResult result = mvc.perform(post("/api/v1/projects")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return read(json, result).get("id").asText();
    }

    /** Запускает экспертизу и возвращает id оценки (ответ 202, статус PENDING). */
    public static String startEvaluation(MockMvc mvc, ObjectMapper json, String token, String projectId)
            throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/projects/" + projectId + "/evaluations")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isAccepted())
                .andReturn();
        return read(json, result).get("id").asText();
    }

    /** Опрашивает питч проекта, пока он в PENDING (до 15 с). */
    public static JsonNode awaitPitch(MockMvc mvc, ObjectMapper json, String token, String projectId)
            throws Exception {
        return awaitStatus(mvc, json, token, "/api/v1/projects/" + projectId + "/pitch");
    }

    /** Опрашивает оценку, как клиент, пока она в PENDING (до 15 с). */
    public static JsonNode awaitEvaluation(MockMvc mvc, ObjectMapper json, String token, String evaluationId)
            throws Exception {
        return awaitStatus(mvc, json, token, "/api/v1/evaluations/" + evaluationId);
    }

    private static JsonNode awaitStatus(MockMvc mvc, ObjectMapper json, String token, String url) throws Exception {
        long deadline = System.nanoTime() + Duration.ofSeconds(15).toNanos();
        while (true) {
            JsonNode body = read(json, mvc.perform(get(url).header("Authorization", bearer(token)))
                    .andExpect(status().isOk())
                    .andReturn());
            if (!"PENDING".equals(body.get("status").asText())) {
                return body;
            }
            if (System.nanoTime() > deadline) {
                throw new AssertionError(url + " не вышел из PENDING за 15 с");
            }
            Thread.sleep(50);
        }
    }

    public static JsonNode read(ObjectMapper json, MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsByteArray());
    }
}
