package kz.astanait.incubator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
class PlatformSkeletonIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Test
    void healthIsUp() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void openApiIsPublished() throws Exception {
        mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").exists());
    }

    /**
     * Выгружает контракт в docs/openapi.yaml при каждой сборке (ключи отсортированы, так что файл меняется
     * только вместе с API). Если папки docs рядом нет (сборка backend отдельно), только проверяет контракт.
     */
    @Test
    void exportsOpenApiYamlToDocs() throws Exception {
        String yaml = mvc.perform(get("/v3/api-docs.yaml").with(request -> {
                    request.setServerPort(8080);
                    return request;
                }))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        assertThat(yaml).contains("/api/v1/auth/demo-login", "/api/v1/projects/{id}", "/api/v1/evaluations/{id}",
                "/api/v1/projects/{projectId}/pitch/file", "/api/v1/mentor/queue", "/api/v1/showcase",
                "/api/v1/analytics/summary", "bearerAuth", "effectiveScore", "authorName");

        Path docs = Path.of("..", "docs");
        if (Files.isDirectory(docs)) {
            Path target = docs.resolve("openapi.yaml");
            String header = "# Сгенерировано из кода бэкенда (PlatformSkeletonIntegrationTest), не править вручную.\n"
                    + "# Обновить: cd backend && ./mvnw verify\n";
            String content = header + yaml.replace("\r\n", "\n");
            // git с autocrlf может отдать файл с CRLF: это не изменение контракта.
            if (!Files.exists(target)
                    || !Files.readString(target, StandardCharsets.UTF_8).replace("\r\n", "\n").equals(content)) {
                Files.writeString(target, content, StandardCharsets.UTF_8);
            }
        }
    }

    @Test
    void corsPreflightAllowsConfiguredOrigin() throws Exception {
        mvc.perform(options("/api/v1/projects")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "authorization,content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }

    @Test
    void corsPreflightRejectsUnknownOrigin() throws Exception {
        mvc.perform(options("/api/v1/projects")
                        .header("Origin", "https://evil.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }
}
