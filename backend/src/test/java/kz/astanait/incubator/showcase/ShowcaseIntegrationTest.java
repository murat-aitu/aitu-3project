package kz.astanait.incubator.showcase;

import static kz.astanait.incubator.support.ApiTestSupport.MGMT_1;
import static kz.astanait.incubator.support.ApiTestSupport.P4_ID;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static kz.astanait.incubator.support.ApiTestSupport.read;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** Витрина: фильтры по направлению, стадии и effectiveScore, сортировка, ошибки параметров. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
class ShowcaseIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    @Test
    void filtersByDirectionAndStage() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        JsonNode industry = search(token, "direction=INDUSTRY");
        assertThat(ids(industry)).contains(P4_ID);
        industry.forEach(p -> assertThat(p.get("direction").asText()).isEqualTo("INDUSTRY"));

        JsonNode pitch = search(token, "stage=PITCH&direction=INDUSTRY");
        assertThat(ids(pitch)).contains(P4_ID);
        pitch.forEach(p -> assertThat(p.get("stage").asText()).isEqualTo("PITCH"));
    }

    @Test
    void minScoreUsesEffectiveScoreAndBestComesFirst() throws Exception {
        String token = login(mvc, json, MGMT_1);
        // P4: ИИ 86, заключение ментора 88. При minScore=87 проект проходит только по effectiveScore.
        JsonNode strong = search(token, "minScore=87");
        assertThat(ids(strong)).contains(P4_ID);
        List<Integer> scores = new ArrayList<>();
        strong.forEach(p -> scores.add(p.get("effectiveScore").asInt()));
        assertThat(scores).allMatch(s -> s >= 87).isSortedAccordingTo((a, b) -> b - a);
        JsonNode p4 = find(strong, P4_ID);
        assertThat(p4.get("latestScore").asInt()).isEqualTo(86);
        assertThat(p4.get("expertScore").asInt()).isEqualTo(88);

        assertThat(search(token, "").size()).isGreaterThanOrEqualTo(5);
    }

    @Test
    void invalidFiltersAreRejected() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        mvc.perform(get("/api/v1/showcase?minScore=101").header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].message").value("minScore от 0 до 100"));
        mvc.perform(get("/api/v1/showcase?direction=SPACE").header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(containsString("EDUCATION")));
        mvc.perform(get("/api/v1/showcase"))
                .andExpect(status().isUnauthorized());
    }

    private JsonNode search(String token, String query) throws Exception {
        return read(json, mvc.perform(get("/api/v1/showcase" + (query.isEmpty() ? "" : "?" + query))
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andReturn());
    }

    private static List<String> ids(JsonNode list) {
        List<String> ids = new ArrayList<>();
        list.forEach(p -> ids.add(p.get("id").asText()));
        return ids;
    }

    private static JsonNode find(JsonNode list, String id) {
        for (JsonNode p : list) {
            if (id.equals(p.get("id").asText())) {
                return p;
            }
        }
        throw new AssertionError("Нет проекта " + id);
    }
}
