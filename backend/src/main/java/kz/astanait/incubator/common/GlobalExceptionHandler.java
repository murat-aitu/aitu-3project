package kz.astanait.incubator.common;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import com.fasterxml.jackson.databind.JsonMappingException;
import com.fasterxml.jackson.databind.exc.InvalidFormatException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * Все ошибки API отдаются как ProblemDetail (application/problem+json) с русским detail.
 * Ошибки валидации дополнительно содержат свойство errors: [{field, message}].
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    /** Элемент списка errors в ответе 400. */
    public record FieldViolation(String field, String message) {
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ProblemDetail> handleApi(ApiException ex, HttpServletRequest req) {
        return respond(ex.getStatus(), ex.getTitle(), ex.getMessage(), req);
    }

    /** Нарушение ограничения БД (например, одновременная вставка уникальной записи) — это конфликт, а не 500. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ProblemDetail> handleDataIntegrity(DataIntegrityViolationException ex,
                                                             HttpServletRequest req) {
        log.warn("Нарушение ограничения БД на {}: {}", req.getRequestURI(), ex.getMostSpecificCause().getMessage());
        return respond(HttpStatus.CONFLICT, "Конфликт",
                "Данные изменились во время запроса. Обновите страницу и повторите действие.", req);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleBodyValidation(MethodArgumentNotValidException ex,
                                                              HttpServletRequest req) {
        List<FieldViolation> errors = new ArrayList<>();
        for (FieldError fe : ex.getBindingResult().getFieldErrors()) {
            errors.add(new FieldViolation(fe.getField(), fe.getDefaultMessage()));
        }
        ex.getBindingResult().getGlobalErrors()
                .forEach(ge -> errors.add(new FieldViolation(ge.getObjectName(), ge.getDefaultMessage())));
        return validationProblem(errors, req);
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ProblemDetail> handleMethodValidation(HandlerMethodValidationException ex,
                                                                HttpServletRequest req) {
        List<FieldViolation> errors = new ArrayList<>();
        ex.getParameterValidationResults().forEach(result -> result.getResolvableErrors().forEach(err ->
                errors.add(new FieldViolation(result.getMethodParameter().getParameterName(),
                        err.getDefaultMessage()))));
        return validationProblem(errors, req);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ProblemDetail> handleConstraintViolation(ConstraintViolationException ex,
                                                                   HttpServletRequest req) {
        List<FieldViolation> errors = ex.getConstraintViolations().stream()
                .map(v -> new FieldViolation(v.getPropertyPath().toString(), v.getMessage()))
                .toList();
        return validationProblem(errors, req);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> handleUnreadable(HttpMessageNotReadableException ex, HttpServletRequest req) {
        String detail = "Не удалось прочитать тело запроса: проверьте, что это корректный JSON.";
        if (ex.getCause() instanceof InvalidFormatException ife && ife.getTargetType() != null
                && ife.getTargetType().isEnum()) {
            detail = "Недопустимое значение поля '" + fieldPath(ife) + "'. Допустимые значения: "
                    + enumValues(ife.getTargetType()) + ".";
        } else if (ex.getCause() instanceof JsonMappingException jme && !jme.getPath().isEmpty()) {
            detail = "Некорректное значение поля '" + fieldPath(jme) + "'.";
        }
        return respond(HttpStatus.BAD_REQUEST, "Некорректный запрос", detail, req);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ProblemDetail> handleTypeMismatch(MethodArgumentTypeMismatchException ex,
                                                            HttpServletRequest req) {
        Class<?> type = ex.getRequiredType();
        String detail;
        if (type != null && type.isEnum()) {
            detail = "Недопустимое значение параметра '" + ex.getName() + "'. Допустимые значения: "
                    + enumValues(type) + ".";
        } else if (type != null && type.getSimpleName().equals("UUID")) {
            detail = "Некорректный идентификатор '" + ex.getValue() + "': ожидается UUID.";
        } else {
            detail = "Некорректное значение параметра '" + ex.getName() + "'.";
        }
        return respond(HttpStatus.BAD_REQUEST, "Некорректный запрос", detail, req);
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ProblemDetail> handleMissingParam(MissingServletRequestParameterException ex,
                                                            HttpServletRequest req) {
        return respond(HttpStatus.BAD_REQUEST, "Некорректный запрос",
                "Не указан обязательный параметр '" + ex.getParameterName() + "'.", req);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ProblemDetail> handleMethod(HttpRequestMethodNotSupportedException ex,
                                                      HttpServletRequest req) {
        return respond(HttpStatus.METHOD_NOT_ALLOWED, "Метод не поддерживается",
                "Метод " + ex.getMethod() + " не поддерживается для этого адреса.", req);
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ProblemDetail> handleMediaType(HttpMediaTypeNotSupportedException ex,
                                                         HttpServletRequest req) {
        return respond(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Неподдерживаемый формат",
                "Тело запроса должно быть в формате application/json.", req);
    }

    @ExceptionHandler(HttpMediaTypeNotAcceptableException.class)
    public ResponseEntity<ProblemDetail> handleNotAcceptable(HttpMediaTypeNotAcceptableException ex,
                                                             HttpServletRequest req) {
        return respond(HttpStatus.NOT_ACCEPTABLE, "Неподдерживаемый формат ответа",
                "Сервер не может вернуть ответ в запрошенном формате.", req);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ProblemDetail> handleNoResource(NoResourceFoundException ex, HttpServletRequest req) {
        return respond(HttpStatus.NOT_FOUND, "Не найдено", "Адрес " + req.getRequestURI() + " не существует.", req);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> handleAccessDenied(AccessDeniedException ex, HttpServletRequest req) {
        return respond(HttpStatus.FORBIDDEN, "Доступ запрещён", "Недостаточно прав для этого действия.", req);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ProblemDetail> handleAuthentication(AuthenticationException ex, HttpServletRequest req) {
        return respond(HttpStatus.UNAUTHORIZED, "Требуется вход", "Войдите в систему, чтобы продолжить.", req);
    }

    @ExceptionHandler(ErrorResponseException.class)
    public ResponseEntity<ProblemDetail> handleErrorResponse(ErrorResponseException ex, HttpServletRequest req) {
        HttpStatusCode status = ex.getStatusCode();
        return respond(status, "Ошибка запроса", "Запрос не может быть выполнен (код " + status.value() + ").", req);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex, HttpServletRequest req) {
        log.error("Необработанная ошибка {} {}", req.getMethod(), req.getRequestURI(), ex);
        return respond(HttpStatus.INTERNAL_SERVER_ERROR, "Внутренняя ошибка",
                "Внутренняя ошибка сервера. Попробуйте ещё раз; если повторится, сообщите команде.", req);
    }

    private ResponseEntity<ProblemDetail> validationProblem(List<FieldViolation> errors, HttpServletRequest req) {
        String fields = errors.stream().map(FieldViolation::field).distinct().collect(Collectors.joining(", "));
        ProblemDetail pd = ProblemDetails.of(HttpStatus.BAD_REQUEST, "Ошибка валидации",
                "Проверьте поля: " + fields + ".", req.getRequestURI());
        pd.setProperty("errors", errors);
        return ResponseEntity.badRequest().body(pd);
    }

    private static ResponseEntity<ProblemDetail> respond(HttpStatusCode status, String title, String detail,
                                                         HttpServletRequest req) {
        return ResponseEntity.status(status).body(ProblemDetails.of(status, title, detail, req.getRequestURI()));
    }

    private static String fieldPath(JsonMappingException ex) {
        return ex.getPath().stream()
                .map(ref -> ref.getFieldName() != null ? ref.getFieldName() : "[" + ref.getIndex() + "]")
                .collect(Collectors.joining("."));
    }

    private static String enumValues(Class<?> enumType) {
        return Arrays.stream(enumType.getEnumConstants()).map(Object::toString).collect(Collectors.joining(", "));
    }
}
