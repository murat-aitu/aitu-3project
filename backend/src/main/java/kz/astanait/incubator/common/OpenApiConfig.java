package kz.astanait.incubator.common;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.ArraySchema;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.OpenApiCustomizer;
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

    /**
     * Ошибки отдаёт GlobalExceptionHandler (ResponseEntity&lt;ProblemDetail&gt;), springdoc их не видит.
     * Добавляет схему Problem и ответы 4XX/5XX ко всем операциям; конкретные коды описаны в summary операций.
     */
    @Bean
    public OpenApiCustomizer problemResponses() {
        return openApi -> {
            Schema<?> fieldError = new ObjectSchema()
                    .addProperty("field", new StringSchema().description("Поле запроса, например title или team[0].fullName"))
                    .addProperty("message", new StringSchema().description("Что не так, по-русски"));
            Schema<?> problem = new ObjectSchema()
                    .description("Ошибка в формате RFC 7807 (application/problem+json)")
                    .addProperty("type", new StringSchema())
                    .addProperty("title", new StringSchema().description("Краткий заголовок, например «Доступ запрещён»"))
                    .addProperty("status", new IntegerSchema())
                    .addProperty("detail", new StringSchema().description("Текст для пользователя, по-русски"))
                    .addProperty("instance", new StringSchema().description("Адрес запроса"))
                    .addProperty("errors", new ArraySchema().items(new Schema<>().$ref("#/components/schemas/FieldError"))
                            .description("Только при ошибке валидации (400)"));
            openApi.getComponents()
                    .addSchemas("FieldError", fieldError)
                    .addSchemas("Problem", problem);
            Content content = new Content().addMediaType("application/problem+json",
                    new MediaType().schema(new Schema<>().$ref("#/components/schemas/Problem")));
            openApi.getPaths().values().forEach(path -> path.readOperations().forEach(op -> op.getResponses()
                    .addApiResponse("4XX", new ApiResponse()
                            .description("400 валидация, 401 нет токена, 403 нет прав, 404 не найдено, 409 конфликт")
                            .content(content))
                    .addApiResponse("5XX", new ApiResponse().description("Ошибка сервера").content(content))));
        };
    }
}
