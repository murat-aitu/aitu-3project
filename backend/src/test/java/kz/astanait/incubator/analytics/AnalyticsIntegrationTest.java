package kz.astanait.incubator.analytics;

import static kz.astanait.incubator.support.ApiTestSupport.MENTOR_1;
import static kz.astanait.incubator.support.ApiTestSupport.MGMT_1;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static kz.astanait.incubator.support.ApiTestSupport.read;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Сводка для руководства на демо-данных. Свой контекст (и своя H2): в общем контексте другие тесты
 * создают проекты, а здесь проверяются точные цифры.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
@TestPropertySource(properties = "test.isolated-context=analytics")
class AnalyticsIntegrationTest {

    private static final String URL = "/api/v1/analytics/summary";

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    @Test
    void summaryOnDemoData() throws Exception {
        JsonNode summary = read(json, mvc.perform(get(URL).header("Authorization", bearer(login(mvc, json, MGMT_1))))
                .andExpect(status().isOk())
                .andReturn());

        assertThat(summary.get("totalProjects").asLong()).isEqualTo(5);
        // Авторы p-1..p-5: три студента; участники без учётной записи не считаются.
        assertThat(summary.get("uniqueStudents").asLong()).isEqualTo(3);
        // effectiveScore: p-1 78, p-3 64, p-4 88 (эксперт поверх ИИ 86), p-5 52; у p-2 оценки нет.
        assertThat(summary.get("averageScore").asDouble()).isEqualTo(70.5);

        JsonNode byStage = summary.get("byStage");
        assertThat(fieldNames(byStage)).containsExactly("IDEA", "VALIDATION", "MVP", "PITCH");
        assertThat(byStage.get("IDEA").asLong()).isEqualTo(1);
        assertThat(byStage.get("VALIDATION").asLong()).isEqualTo(2);
        assertThat(byStage.get("MVP").asLong()).isEqualTo(1);
        assertThat(byStage.get("PITCH").asLong()).isEqualTo(1);

        JsonNode bySchool = summary.get("bySchool");
        assertThat(fieldNames(bySchool)).containsExactly("Школа IT", "Школа бизнеса", "Школа инженерии");
        assertThat(bySchool.get("Школа IT").asLong()).isEqualTo(2);
        assertThat(bySchool.get("Школа бизнеса").asLong()).isEqualTo(2);
        assertThat(bySchool.get("Школа инженерии").asLong()).isEqualTo(1);
    }

    @Test
    void onlyManagementCommercializationAndAdmin() throws Exception {
        mvc.perform(get(URL).header("Authorization", bearer(login(mvc, json, STUDENT_1))))
                .andExpect(status().isForbidden());
        mvc.perform(get(URL).header("Authorization", bearer(login(mvc, json, MENTOR_1))))
                .andExpect(status().isForbidden());
        mvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void averageRoundsToOneDecimal() {
        assertThat(AnalyticsService.average(List.of())).isNull();
        assertThat(AnalyticsService.average(List.of(70, 71, 71))).isEqualTo(70.7);
        assertThat(AnalyticsService.average(List.of(70, 70, 71))).isEqualTo(70.3);
        assertThat(AnalyticsService.average(List.of(0, 1))).isEqualTo(0.5);
    }

    private static List<String> fieldNames(JsonNode node) {
        List<String> names = new ArrayList<>();
        node.fieldNames().forEachRemaining(names::add);
        return names;
    }
}
