package kz.astanait.incubator.pitch;

import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.awaitPitch;
import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.createProject;
import static kz.astanait.incubator.support.ApiTestSupport.login;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** Модель недоступна: без запасного режима питч FAILED, а скачать файл нельзя (409). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
class PitchFailureIntegrationTest {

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
                .thenThrow(new LlmException("сервис модели временно недоступен"));
    }

    @Test
    void failsAfterTwoErrorsAndFileIsConflict() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        String projectId = createProject(mvc, json, token, "Питч без модели");
        mvc.perform(post("/api/v1/projects/" + projectId + "/pitch").header("Authorization", bearer(token)))
                .andExpect(status().isAccepted());

        JsonNode result = awaitPitch(mvc, json, token, projectId);

        assertThat(result.get("status").asText()).isEqualTo("FAILED");
        assertThat(result.get("errorMessage").asText())
                .isEqualTo("Не удалось сгенерировать питч: сервис модели временно недоступен. Попробуйте ещё раз.");
        assertThat(result.has("slides")).isFalse();
        verify(llm, times(2)).complete(anyString(), anyString(), any());
        mvc.perform(get("/api/v1/projects/" + projectId + "/pitch/file").header("Authorization", bearer(token)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Генерация питча не удалась. Запустите её ещё раз."));
    }
}
