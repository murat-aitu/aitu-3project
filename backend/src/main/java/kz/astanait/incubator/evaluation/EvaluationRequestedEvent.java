package kz.astanait.incubator.evaluation;

import java.util.UUID;

/** Оценка создана в статусе PENDING; обработка начинается после коммита транзакции. */
public record EvaluationRequestedEvent(UUID evaluationId) {
}
