package kz.astanait.incubator.pitch;

import java.util.UUID;

/** Генерация питча запрошена (статус PENDING); обработка начинается после коммита. */
public record PitchRequestedEvent(UUID pitchId) {
}
