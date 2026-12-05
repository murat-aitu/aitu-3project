package kz.astanait.incubator.evaluation;

import java.util.Locale;
import java.util.Optional;

import com.fasterxml.jackson.annotation.JsonProperty;

/** Критерий экспертизы. В JSON в нижнем регистре, как CriterionKey в web/src/domain/types.ts. */
public enum CriterionKey {
    @JsonProperty("relevance") RELEVANCE,
    @JsonProperty("novelty") NOVELTY,
    @JsonProperty("market") MARKET,
    @JsonProperty("feasibility") FEASIBILITY,
    @JsonProperty("competitors") COMPETITORS;

    /** Ключ в JSON (relevance, novelty, ...). */
    public String json() {
        return name().toLowerCase(Locale.ROOT);
    }

    public static Optional<CriterionKey> fromJson(String value) {
        if (value == null) {
            return Optional.empty();
        }
        for (CriterionKey key : values()) {
            if (key.json().equals(value.trim())) {
                return Optional.of(key);
            }
        }
        return Optional.empty();
    }
}
