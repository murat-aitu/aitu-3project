package kz.astanait.incubator.common;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Описание API для Swagger UI (/swagger-ui.html) и docs/openapi.yaml. */
@Configuration
public class OpenApiConfig {

    public static final String BEARER = "bearerAuth";

    @Bean
    public OpenAPI incubatorOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Платформа инкубации студенческих проектов: API")
                        .version("v1")
                        .description("""
                                Единый REST API для web и mobile.
                                Вход в демо: POST /api/v1/auth/demo-login, затем кнопка Authorize и токен.
                                Ошибки: application/problem+json (RFC 7807), русский текст в detail;
                                ошибки валидации содержат errors: [{field, message}].
                                ИИ-оценка всегда автоматическая (automatic: true); заключение ментора имеет приоритет."""))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }
}
