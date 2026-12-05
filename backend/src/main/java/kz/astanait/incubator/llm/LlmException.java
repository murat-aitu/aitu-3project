package kz.astanait.incubator.llm;

/**
 * Ошибка вызова модели. Сообщение на русском, короткое, без технических деталей и секретов:
 * оно попадает в errorMessage оценки, которую видит студент.
 */
public class LlmException extends RuntimeException {

    public LlmException(String message) {
        super(message);
    }

    public LlmException(String message, Throwable cause) {
        super(message, cause);
    }
}
