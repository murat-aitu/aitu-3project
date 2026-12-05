package kz.astanait.incubator.evaluation;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Передаёт оценку в пул потоков только после коммита: обработчик гарантированно видит PENDING-запись.
 * Если очередь пула заполнена, оценка сразу становится FAILED, а не висит в PENDING.
 */
@Component
public class EvaluationDispatcher {

    private static final Logger log = LoggerFactory.getLogger(EvaluationDispatcher.class);

    private final EvaluationProcessor processor;

    public EvaluationDispatcher(EvaluationProcessor processor) {
        this.processor = processor;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onRequested(EvaluationRequestedEvent event) {
        try {
            processor.processAsync(event.evaluationId());
        } catch (TaskRejectedException e) {
            log.warn("Оценка {}: очередь обработки заполнена", event.evaluationId());
            processor.markFailed(event.evaluationId(),
                    "Сервер перегружен: слишком много экспертиз в очереди. Попробуйте через минуту.");
        }
    }
}
