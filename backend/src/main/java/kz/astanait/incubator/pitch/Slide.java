package kz.astanait.incubator.pitch;

import java.util.List;

/** Слайд питча: заголовок, пункты и текст для выступающего. Модель влияет только на текст, не на вёрстку. */
public record Slide(String title, List<String> bullets, String notes) {

    public Slide {
        bullets = bullets == null ? List.of() : List.copyOf(bullets);
        notes = notes == null ? "" : notes;
    }
}
