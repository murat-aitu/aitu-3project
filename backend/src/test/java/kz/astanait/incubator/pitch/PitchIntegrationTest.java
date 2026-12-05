package kz.astanait.incubator.pitch;

import static kz.astanait.incubator.support.ApiTestSupport.MENTOR_1;
import static kz.astanait.incubator.support.ApiTestSupport.P1_ID;
import static kz.astanait.incubator.support.ApiTestSupport.P2_ID;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_1;
import static kz.astanait.incubator.support.ApiTestSupport.STUDENT_2;
import static kz.astanait.incubator.support.ApiTestSupport.awaitPitch;
import static kz.astanait.incubator.support.ApiTestSupport.bearer;
import static kz.astanait.incubator.support.ApiTestSupport.createProject;
import static kz.astanait.incubator.support.ApiTestSupport.login;
import static kz.astanait.incubator.support.ApiTestSupport.read;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.llm.FakeLlmClient;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** Питч на заглушке модели: генерация, повторный запрос, PPTX, новая версия проекта, права. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
class PitchIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    @Test
    void generateDownloadAndRegenerateOnNewVersion() throws Exception {
        String token = login(mvc, json, STUDENT_1);
        String projectId = createProject(mvc, json, token, "Питч-тест");

        JsonNode started = read(json, mvc.perform(post("/api/v1/projects/" + projectId + "/pitch")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.projectVersion").value(1))
                .andExpect(jsonPath("$.automatic").value(true))
                .andExpect(jsonPath("$.slides").doesNotExist())
                .andReturn());

        JsonNode done = awaitPitch(mvc, json, token, projectId);
        assertThat(done.get("status").asText()).isEqualTo("DONE");
        assertThat(done.get("modelVersion").asText()).isEqualTo(FakeLlmClient.MODEL);
        assertThat(done.get("promptVersion").asText()).isEqualTo("pitch-v1");
        assertThat(done.get("slides")).hasSize(9);
        assertThat(done.get("slides").get(0).get("title").asText()).isEqualTo("Питч-тест");
        // Модель видит только роли; имена команды бэкенд подставляет сам.
        assertThat(done.get("slides").get(6).get("title").asText()).isEqualTo("Команда");
        assertThat(done.get("slides").get(6).get("bullets").get(0).asText()).isEqualTo("Алия Нурланова — Лидер");
        assertThat(done.has("rawRequest")).isFalse();

        // Готовый питч той же версии отдаётся без новой генерации.
        mvc.perform(post("/api/v1/projects/" + projectId + "/pitch").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(started.get("id").asText()))
                .andExpect(jsonPath("$.status").value("DONE"));

        byte[] file = mvc.perform(get("/api/v1/projects/" + projectId + "/pitch/file")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(content().contentType(PitchController.PPTX))
                .andExpect(header().string("Content-Disposition", containsString("attachment")))
                .andExpect(header().string("Content-Disposition", containsString(".pptx")))
                .andReturn().getResponse().getContentAsByteArray();
        try (XMLSlideShow ppt = new XMLSlideShow(new ByteArrayInputStream(file))) {
            assertThat(ppt.getSlides()).hasSize(9);
        }

        // Ментор может скачать питч любого проекта.
        mvc.perform(get("/api/v1/projects/" + projectId + "/pitch/file")
                        .header("Authorization", bearer(login(mvc, json, MENTOR_1))))
                .andExpect(status().isOk());

        // После правки проекта питч генерируется заново по новой версии.
        mvc.perform(put("/api/v1/projects/" + projectId)
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Питч-тест 2.0\"}"))
                .andExpect(jsonPath("$.version").value(2));
        mvc.perform(post("/api/v1/projects/" + projectId + "/pitch").header("Authorization", bearer(token)))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.projectVersion").value(2));
        JsonNode second = awaitPitch(mvc, json, token, projectId);
        assertThat(second.get("slides").get(0).get("title").asText()).isEqualTo("Питч-тест 2.0");

        mvc.perform(post("/api/v1/projects/" + projectId + "/pitch?regenerate=true")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isAccepted());
        assertThat(awaitPitch(mvc, json, token, projectId).get("status").asText()).isEqualTo("DONE");
    }

    @Test
    void permissionsAndMissingPitch() throws Exception {
        String other = login(mvc, json, STUDENT_2);
        mvc.perform(post("/api/v1/projects/" + P1_ID + "/pitch").header("Authorization", bearer(other)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/projects/" + P1_ID + "/pitch").header("Authorization", bearer(other)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/projects/" + P1_ID + "/pitch")
                        .header("Authorization", bearer(login(mvc, json, MENTOR_1))))
                .andExpect(status().isForbidden());

        String owner = login(mvc, json, STUDENT_1);
        mvc.perform(get("/api/v1/projects/" + P2_ID + "/pitch").header("Authorization", bearer(owner)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Питч для проекта ещё не создан."));
        mvc.perform(get("/api/v1/projects/" + P2_ID + "/pitch/file").header("Authorization", bearer(owner)))
                .andExpect(status().isNotFound());
    }
}
