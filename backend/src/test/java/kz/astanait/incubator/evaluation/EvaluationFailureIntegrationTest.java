package kz.astanait.incubator.evaluation;

import static kz.astanait.incubator.evaluation.TestMethodology.validOutput;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.awaitEvaluation;
import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.createProject;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static kz.astanait.incubator.support.ApiTestSupport.startEvaluation;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.common.Times;
import kz.astanait.incubator.llm.LlmClient;
import kz.astanait.incubator.llm.LlmException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** Сбои модели: повтор после невалидного ответа, FAILED после двух ошибок, 409, восстановление после рестарта. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
class EvaluationFailureIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    EvaluationRepository evaluations;
    @Autowired
    EvaluationRecovery recovery;

    @MockitoBean
    LlmClient llm;

    @BeforeEach
    void model() {
        when(llm.modelName()).thenReturn("mock-llm");
    }

    @Test
    void retriesOnceAfterInvalidOutput() throws Exception {
        when(llm.complete(anyString(), anyString(), any()))
                .thenReturn("Извините, сейчас не могу ответить.")
                .thenReturn(validOutput(80, 70, 60, 50, 40));
        String token = login(mvc, json, STUDENT_1);
        String projectId = createProject(mvc, json, token, "Повтор после мусора");

        JsonNode result = awaitEvaluation(mvc, json, token, startEvaluation(mvc, json, token, projectId));

        assertThat(result.get("status").asText()).isEqualTo("DONE");
        assertThat(result.get("totalScore").asInt()).isEqualTo(62);
        assertThat(result.get("modelVersion").asText()).isEqualTo("mock-llm");
        verify(llm, times(2)).complete(anyString(), anyString(), any());
    }

    @Test
    void failsAfterTwoModelErrorsAndKeepsProjectScore() throws Exception {
        when(llm.complete(anyString(), anyString(), any()))
                .thenThrow(new LlmException("сервис модели временно недоступен"));
        String token = login(mvc, json, STUDENT_1);
        String projectId = createProject(mvc, json, token, "Модель недоступна");

        JsonNode result = awaitEvaluation(mvc, json, token, startEvaluation(mvc, json, token, projectId));

        assertThat(result.get("status").asText()).isEqualTo("FAILED");
        assertThat(result.get("errorMessage").asText())
                .isEqualTo("Не удалось получить ИИ-оценку: сервис модели временно недоступен. Попробуйте ещё раз.");
        assertThat(result.has("totalScore")).isFalse();
        assertThat(result.has("criteria")).isFalse();
        verify(llm, times(2)).complete(anyString(), anyString(), any());
        mvc.perform(get("/api/v1/projects/" + projectId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.latestScore").doesNotExist());
    }

    @Test
    void secondStartWhilePendingIsConflict() throws Exception {
        CountDownLatch release = new CountDownLatch(1);
        when(llm.complete(anyString(), anyString(), any())).thenAnswer(invocation -> {
            release.await(10, TimeUnit.SECONDS);
            return validOutput(90, 80, 70, 60, 50);
        });
        String token = login(mvc, json, STUDENT_1);
        String projectId = createProject(mvc, json, token, "Двойной запуск");
        String evaluationId = startEvaluation(mvc, json, token, projectId);

        mvc.perform(post("/api/v1/projects/" + projectId + "/evaluations").header("Authorization", bearer(token)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title").value("Конфликт"))
                .andExpect(jsonPath("$.detail").value("Экспертиза этого проекта уже выполняется. Дождитесь результата."));

        release.countDown();
        assertThat(awaitEvaluation(mvc, json, token, evaluationId).get("status").asText()).isEqualTo("DONE");
    }

    @Test
    void pendingEvaluationsFailAfterRestart() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        UUID projectId = UUID.fromString(createProject(mvc, json, token, "Перезапуск сервера"));
        UUID evaluationId = UUID.randomUUID();
        evaluations.save(Evaluation.pending(evaluationId, projectId, 1, "expert-v1", Times.now()));

        recovery.failInterrupted();

        JsonNode result = awaitEvaluation(mvc, json, token, evaluationId.toString());
        assertThat(result.get("status").asText()).isEqualTo("FAILED");
        assertThat(result.get("errorMessage").asText()).isEqualTo(EvaluationRecovery.INTERRUPTED);
    }
}
