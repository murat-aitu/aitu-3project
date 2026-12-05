package kz.astanait.incubator.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

    public static JsonNode read(ObjectMapper json, MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsByteArray());
    }
}
