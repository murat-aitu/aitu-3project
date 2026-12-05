package kz.astanait.incubator.pitch;

import java.util.List;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

/** Слайды в pitches.slides_json: JSON-массив Slide. */
@Component
public class SlidesJson {

    private static final TypeReference<List<Slide>> TYPE = new TypeReference<>() {
    };

    private final ObjectMapper json;

    public SlidesJson(ObjectMapper json) {
        this.json = json;
    }

    public String write(List<Slide> slides) {
        try {
            return json.writeValueAsString(slides);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Не удалось сохранить слайды", e);
        }
    }

    public List<Slide> read(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        try {
            return json.readValue(value, TYPE);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Повреждённый JSON слайдов", e);
        }
    }
}
