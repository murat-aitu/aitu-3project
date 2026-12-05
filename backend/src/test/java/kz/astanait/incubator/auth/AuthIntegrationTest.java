package kz.astanait.incubator.auth;

import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.support.ApiTestSupport;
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
class AuthIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    @Test
    void demoUsersArePublicAndSeeded() throws Exception {
        mvc.perform(get("/api/v1/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)))
                .andExpect(jsonPath("$[0].id").value("00000000-0000-4000-8000-000000000001"))
                .andExpect(jsonPath("$[0].role").value("STUDENT"))
                .andExpect(jsonPath("$[0].school").value("Школа IT"));
    }

    @Test
    void demoLoginByRoleReturnsTokenAndUser() throws Exception {
        mvc.perform(post("/api/v1/auth/demo-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"MENTOR\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.fullName").value("Ерлан Бекметов"))
                .andExpect(jsonPath("$.user.role").value("MENTOR"))
                // Необязательные поля без значения не отправляются, как в types.ts.
                .andExpect(jsonPath("$.user.school").doesNotExist());
    }

    @Test
    void meReturnsUserFromToken() throws Exception {
        String token = login(mvc, json, ApiTestSupport.STUDENT_1);
        mvc.perform(get("/api/v1/me").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("00000000-0000-4000-8000-000000000001"))
                .andExpect(jsonPath("$.fullName").value("Алия Нурланова"))
                .andExpect(jsonPath("$.course").value(3));
    }

    @Test
    void demoLoginAcceptsUuid() throws Exception {
        String token = login(mvc, json, "00000000-0000-4000-8000-000000000021");
        mvc.perform(get("/api/v1/me").header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.role").value("MANAGEMENT"));
    }

    @Test
    void demoLoginRequiresExactlyOneField() throws Exception {
        mvc.perform(post("/api/v1/auth/demo-login").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Укажите ровно одно поле: role или userId."));
    }

    @Test
    void demoLoginRejectsUnknownRoleValue() throws Exception {
        mvc.perform(post("/api/v1/auth/demo-login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"BOSS\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("Допустимые значения")));
    }

    @Test
    void unknownDemoUserIsNotFound() throws Exception {
        mvc.perform(post("/api/v1/auth/demo-login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":\"u-nobody\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void missingTokenGives401ProblemDetail() throws Exception {
        mvc.perform(get("/api/v1/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Bearer"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.title").value("Требуется вход"))
                .andExpect(jsonPath("$.instance").value("/api/v1/me"));
    }

    @Test
    void invalidTokenGives401() throws Exception {
        mvc.perform(get("/api/v1/me").header("Authorization", "Bearer not-a-jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Токен недействителен или истёк. Войдите снова."));
    }

    @Test
    void studentCannotOpenMentorQueue() throws Exception {
        String token = login(mvc, json, ApiTestSupport.STUDENT_1);
        mvc.perform(get("/api/v1/mentor/queue").header("Authorization", bearer(token)))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.title").value("Доступ запрещён"));
    }

    @Test
    void studentCannotOpenAnalytics() throws Exception {
        String token = login(mvc, json, ApiTestSupport.STUDENT_1);
        mvc.perform(get("/api/v1/analytics/summary").header("Authorization", bearer(token)))
                .andExpect(status().isForbidden());
    }
}
