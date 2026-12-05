package kz.astanait.incubator.llm;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * Загружает промпты из resources/prompts. Версия промпта = имя файла без расширения (expert-v1).
 * Формат файла: необязательный HTML-комментарий, затем строки "=== SYSTEM ===" и "=== USER ===".
 */
@Component
public class PromptLibrary {

    private static final Pattern NAME = Pattern.compile("[a-z0-9][a-z0-9-]*");
    private static final String SYSTEM_MARK = "=== SYSTEM ===";
    private static final String USER_MARK = "=== USER ===";

    private final Map<String, PromptTemplate> cache = new ConcurrentHashMap<>();

    public PromptTemplate get(String name) {
        return cache.computeIfAbsent(name, PromptLibrary::load);
    }

    private static PromptTemplate load(String name) {
        if (name == null || !NAME.matcher(name).matches()) {
            throw new IllegalArgumentException("Некорректное имя промпта: " + name);
        }
        String text;
        try (InputStream in = new ClassPathResource("prompts/" + name + ".md").getInputStream()) {
            text = new String(in.readAllBytes(), StandardCharsets.UTF_8).replace("\r\n", "\n");
        } catch (IOException e) {
            throw new IllegalStateException("Не найден промпт prompts/" + name + ".md", e);
        }
        int sys = text.indexOf(SYSTEM_MARK);
        int usr = text.indexOf(USER_MARK);
        if (sys < 0 || usr < 0 || usr < sys) {
            throw new IllegalStateException("В prompts/" + name + ".md нужны разделы " + SYSTEM_MARK + " и " + USER_MARK);
        }
        String system = text.substring(sys + SYSTEM_MARK.length(), usr).strip();
        String user = text.substring(usr + USER_MARK.length()).strip();
        return new PromptTemplate(name, system, user);
    }
}
