package kz.astanait.incubator.llm;

/** Ответ модели получен, но не соответствует ожидаемой структуре JSON. */
public class InvalidModelOutputException extends RuntimeException {

    public InvalidModelOutputException(String message) {
        super(message);
    }
}
