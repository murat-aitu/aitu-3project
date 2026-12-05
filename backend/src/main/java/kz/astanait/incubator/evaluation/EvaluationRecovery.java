package kz.astanait.incubator.evaluation;

import kz.astanait.incubator.common.Times;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * При старте все PENDING-оценки помечаются FAILED: их потоки погибли вместе с прежним процессом.
 * Рассчитано на один экземпляр бэкенда (MVP); для нескольких экземпляров нужна очередь задач.
 */
@Component
public class EvaluationRecovery {

    public static final String INTERRUPTED = "Оценка прервана перезапуском сервера. Запустите её ещё раз.";
    private static final Logger log = LoggerFactory.getLogger(EvaluationRecovery.class);

    private final EvaluationRepository evaluations;

    public EvaluationRecovery(EvaluationRepository evaluations) {
        this.evaluations = evaluations;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void failInterrupted() {
        int failed = evaluations.failAll(EvaluationStatus.PENDING, EvaluationStatus.FAILED, INTERRUPTED, Times.now());
        if (failed > 0) {
            log.warn("Прерванных перезапуском оценок: {}, помечены FAILED", failed);
        }
    }
}
