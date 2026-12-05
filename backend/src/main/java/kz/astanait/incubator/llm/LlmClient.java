package kz.astanait.incubator.llm;

/**
 * Единственная точка вызова языковой модели. Реализация выбирается свойством llm.provider,
 * поэтому смена модели (облако -> локальная в контуре университета) не трогает бизнес-логику.
 */
public interface LlmClient {

    /**
     * @param system  системный промпт (инструкции)
     * @param user    сообщение пользователя (данные проекта внутри тега project)
     * @param options лимиты и метка операции
     * @return текст ответа модели
     * @throws LlmException модель недоступна, ответила ошибкой, отказалась или обрезала ответ
     */
    String complete(String system, String user, LlmOptions options);

    /** Идентификатор модели для аудита (сохраняется в modelVersion). */
    String modelName();
}
