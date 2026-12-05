package kz.astanait.incubator.pitch;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.llm.InvalidModelOutputException;
import kz.astanait.incubator.llm.ModelOutput;
import org.springframework.stereotype.Component;

/**
 * Разбирает и проверяет ответ модели: {"slides":[{"title","bullets":[],"notes"}]}, 8-10 слайдов,
 * у каждого заголовок и 1-6 пунктов. Слишком длинный текст обрезается, а не отклоняется.
 */
@Component
public class PitchResultParser {

    static final int MIN_SLIDES = 8;
    static final int MAX_SLIDES = 10;
    static final int MAX_BULLETS = 6;
    private static final int TITLE_LIMIT = 120;
    private static final int BULLET_LIMIT = 300;
    private static final int NOTES_LIMIT = 2000;

    private final ObjectMapper json;

    public PitchResultParser(ObjectMapper json) {
        this.json = json;
    }

    public List<Slide> parse(String raw) {
        JsonNode root;
        try {
            root = json.readTree(ModelOutput.extractJsonObject(raw));
        } catch (JsonProcessingException e) {
            throw new InvalidModelOutputException("ответ не является корректным JSON");
        }
        JsonNode slidesNode = root == null ? null : root.get("slides");
        if (slidesNode == null || !slidesNode.isArray()) {
            throw new InvalidModelOutputException("нет массива slides");
        }
        if (slidesNode.size() < MIN_SLIDES || slidesNode.size() > MAX_SLIDES) {
            throw new InvalidModelOutputException("слайдов должно быть от " + MIN_SLIDES + " до " + MAX_SLIDES
                    + ", получено " + slidesNode.size());
        }
        List<Slide> slides = new ArrayList<>();
        for (int i = 0; i < slidesNode.size(); i++) {
            slides.add(slide(slidesNode.get(i), i + 1));
        }
        return List.copyOf(slides);
    }

    private static Slide slide(JsonNode node, int number) {
        if (!node.isObject()) {
            throw new InvalidModelOutputException("слайд " + number + " должен быть объектом");
        }
        JsonNode title = node.get("title");
        if (title == null || !title.isTextual() || title.asText().isBlank()) {
            throw new InvalidModelOutputException("у слайда " + number + " нет заголовка");
        }
        JsonNode bulletsNode = node.get("bullets");
        if (bulletsNode == null || !bulletsNode.isArray()) {
            throw new InvalidModelOutputException("у слайда " + number + " нет массива bullets");
        }
        List<String> bullets = new ArrayList<>();
        for (JsonNode b : bulletsNode) {
            if (!b.isTextual()) {
                throw new InvalidModelOutputException("пункт слайда " + number + " должен быть строкой");
            }
            if (!b.asText().isBlank()) {
                bullets.add(limit(b.asText().strip(), BULLET_LIMIT));
            }
        }
        if (bullets.isEmpty() || bullets.size() > MAX_BULLETS) {
            throw new InvalidModelOutputException("на слайде " + number + " должно быть от 1 до " + MAX_BULLETS
                    + " пунктов, получено " + bullets.size());
        }
        JsonNode notes = node.get("notes");
        String notesText = notes != null && notes.isTextual() ? limit(notes.asText().strip(), NOTES_LIMIT) : "";
        return new Slide(limit(title.asText().strip(), TITLE_LIMIT), bullets, notesText);
    }

    private static String limit(String text, int max) {
        return text.length() > max ? text.substring(0, max - 1) + "…" : text;
    }
}
