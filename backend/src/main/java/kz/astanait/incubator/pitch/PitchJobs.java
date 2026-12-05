package kz.astanait.incubator.pitch;

import kz.astanait.incubator.common.Times;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Жизненный цикл фоновых генераций питча: запуск после коммита и восстановление после перезапуска
 * (PENDING -> FAILED). Рассчитано на один экземпляр бэкенда.
 */
@Component
public class PitchJobs {

    public static final String INTERRUPTED = "Генерация питча прервана перезапуском сервера. Запустите её ещё раз.";
    private static final Logger log = LoggerFactory.getLogger(PitchJobs.class);

    private final PitchProcessor processor;
    private final PitchRepository pitches;

    public PitchJobs(PitchProcessor processor, PitchRepository pitches) {
        this.processor = processor;
        this.pitches = pitches;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onRequested(PitchRequestedEvent event) {
        try {
            processor.processAsync(event.pitchId());
        } catch (TaskRejectedException e) {
            log.warn("Питч {}: очередь обработки заполнена", event.pitchId());
            processor.markFailed(event.pitchId(),
                    "Сервер перегружен: слишком много задач в очереди. Попробуйте через минуту.");
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void failInterrupted() {
        int failed = pitches.failAll(PitchStatus.PENDING, PitchStatus.FAILED, INTERRUPTED, Times.now());
        if (failed > 0) {
            log.warn("Прерванных перезапуском генераций питча: {}, помечены FAILED", failed);
        }
    }
}
