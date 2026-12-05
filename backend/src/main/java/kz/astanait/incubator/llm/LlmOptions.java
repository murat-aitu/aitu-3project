package kz.astanait.incubator.llm;

/**
 * @param maxTokens предел длины ответа
 * @param operation метка операции для журналов (evaluation, pitch)
 */
public record LlmOptions(int maxTokens, String operation) {

    public static final String EVALUATION = "evaluation";
    public static final String PITCH = "pitch";
}
