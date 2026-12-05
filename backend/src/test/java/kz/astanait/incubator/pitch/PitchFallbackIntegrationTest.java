package kz.astanait.incubator.pitch;

import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.awaitPitch;
import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.createProject;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.llm.LlmClient;
import kz.astanait.incubator.llm.LlmException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** pitch.fallback-on-error=true: при недоступной модели питч собирается по шаблону из полей проекта. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
@TestPropertySource(properties = "pitch.fallback-on-error=true")
class PitchFallbackIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    @MockitoBean
    LlmClient llm;

    @Test
    void templatePitchWhenModelIsDown() throws Exception {
        when(llm.modelName()).thenReturn("mock-llm");
        when(llm.complete(anyString(), anyString(), any()))
                .thenThrow(new LlmException("модель не ответила вовремя или недоступна сеть"));
        String token = login(mvc, json, STUDENT_1);
        String projectId = createProject(mvc, json, token, "Питч по шаблону");
        mvc.perform(post("/api/v1/projects/" + projectId + "/pitch").header("Authorization", bearer(token)))
                .andExpect(status().isAccepted());

        JsonNode result = awaitPitch(mvc, json, token, projectId);

        assertThat(result.get("status").asText()).isEqualTo("DONE");
        assertThat(result.get("modelVersion").asText()).isEqualTo(PitchProcessor.FALLBACK_MODEL);
        assertThat(result.get("slides")).hasSize(9);
        assertThat(result.get("slides").get(6).get("bullets").get(0).asText()).isEqualTo("Алия Нурланова — Лидер");
        mvc.perform(get("/api/v1/projects/" + projectId + "/pitch/file").header("Authorization", bearer(token)))
                .andExpect(status().isOk());
    }
}
