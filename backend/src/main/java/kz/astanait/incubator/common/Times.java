package kz.astanait.incubator.common;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/** Текущее время с точностью до миллисекунд: одинаково в H2, PostgreSQL и в JSON-ответах. */
public final class Times {

    private Times() {
    }

    public static Instant now() {
        return Instant.now().truncatedTo(ChronoUnit.MILLIS);
    }
}
