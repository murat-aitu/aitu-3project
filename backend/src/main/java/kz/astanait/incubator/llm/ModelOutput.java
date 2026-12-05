package kz.astanait.incubator.llm;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Разбор текста ответа модели и подготовка недоверенных данных для промпта. */
public final class ModelOutput {

    private static final Pattern FENCED = Pattern.compile("```(?:json|JSON)?\\s*(\\{.*?})\\s*```", Pattern.DOTALL);
    private static final Pattern PROJECT_TAG = Pattern.compile("(?i)<\\s*/?\\s*project\\s*>");

    private ModelOutput() {
    }

    /**
     * Вырезает JSON-объект из ответа: из блока ```json ... ```, если модель его добавила,
     * иначе от первой '{' до последней '}'.
     */
    public static String extractJsonObject(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new InvalidModelOutputException("пустой ответ");
        }
        String text = raw.strip();
        Matcher fenced = FENCED.matcher(text);
        if (fenced.find()) {
            return fenced.group(1);
        }
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start < 0 || end <= start) {
            throw new InvalidModelOutputException("в ответе нет JSON-объекта");
        }
        return text.substring(start, end + 1);
    }

    /**
     * Текст студента вставляется в промпт между тегами project. Убираем из него сами теги,
     * чтобы студент не мог «закрыть» блок данных и дописать свои инструкции.
     */
    public static String neutralizeProjectTags(String untrusted) {
        return PROJECT_TAG.matcher(untrusted).replaceAll("[project]");
    }
}
