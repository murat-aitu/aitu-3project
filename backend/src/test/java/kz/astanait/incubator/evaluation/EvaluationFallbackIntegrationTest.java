package kz.astanait.incubator.evaluation;

import static kz.astanait.incubator.support.ApiTestSupport.P1_ID;
import static kz.astanait.incubator.support.ApiTestSupport.P2_ID;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.awaitEvaluation;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static kz.astanait.incubator.support.ApiTestSupport.startEvaluation;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.llm.LlmClient;
import kz.astanait.incubator.llm.LlmException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** evaluation.fallback-on-error=true: при недоступной модели выдаётся сохранённая демо-оценка проекта. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
@TestPropertySource(properties = "evaluation.fallback-on-error=true")
class EvaluationFallbackIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    @MockitoBean
    LlmClient llm;

    @BeforeEach
    void modelIsDown() {
        when(llm.modelName()).thenReturn("mock-llm");
        when(llm.complete(anyString(), anyString(), any()))
                .thenThrow(new LlmException("модель не ответила вовремя или недоступна сеть"));
    }

    @Test
    void projectWithSeedEvaluationGetsCachedResult() throws Exception {
        String token = login(mvc, json, STUDENT_1);

        JsonNode result = awaitEvaluation(mvc, json, token, startEvaluation(mvc, json, token, P1_ID));

        assertThat(result.get("status").asText()).isEqualTo("DONE");
        assertThat(result.get("modelVersion").asText()).isEqualTo(EvaluationProcessor.FALLBACK_MODEL);
        assertThat(result.get("totalScore").asInt()).isEqualTo(78);
        assertThat(result.get("criteria")).hasSize(5);
        assertThat(result.get("projectVersion").asInt()).isEqualTo(3);
    }

    @Test
    void projectWithoutSeedEvaluationStillFails() throws Exception {
        String token = login(mvc, json, STUDENT_1);

        JsonNode result = awaitEvaluation(mvc, json, token, startEvaluation(mvc, json, token, P2_ID));

        assertThat(result.get("status").asText()).isEqualTo("FAILED");
        assertThat(result.get("errorMessage").asText()).contains("модель не ответила вовремя");
    }
}
