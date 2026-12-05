package kz.astanait.incubator.pitch;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.common.AsyncConfig;
import kz.astanait.incubator.common.Times;
import kz.astanait.incubator.llm.InvalidModelOutputException;
import kz.astanait.incubator.llm.LlmClient;
import kz.astanait.incubator.llm.LlmException;
import kz.astanait.incubator.llm.LlmOptions;
import kz.astanait.incubator.llm.LlmProperties;
import kz.astanait.incubator.project.ProjectSnapshot;
import kz.astanait.incubator.project.ProjectSnapshots;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Генерация питча: промпт по снимку версии проекта, вызов модели вне транзакции, проверка слайдов,
 * один повтор, имена команды на слайд «Команда», запасной шаблон при pitch.fallback-on-error.
 */
@Component
public class PitchProcessor {

    public static final String FALLBACK_MODEL = "fallback-template";
    private static final Logger log = LoggerFactory.getLogger(PitchProcessor.class);
    private static final int MAX_ATTEMPTS = 2;

    private final PitchRepository pitches;
    private final ProjectSnapshots snapshots;
    private final PitchPromptBuilder prompts;
    private final PitchResultParser parser;
    private final SlidesJson slidesJson;
    private final LlmClient llm;
    private final LlmProperties llmProps;
    private final PitchProperties props;
    private final ObjectMapper json;
    private final TransactionTemplate tx;

    public PitchProcessor(PitchRepository pitches, ProjectSnapshots snapshots, PitchPromptBuilder prompts,
                          PitchResultParser parser, SlidesJson slidesJson, LlmClient llm, LlmProperties llmProps,
                          PitchProperties props, ObjectMapper json, PlatformTransactionManager txManager) {
        this.pitches = pitches;
        this.snapshots = snapshots;
        this.prompts = prompts;
        this.parser = parser;
        this.slidesJson = slidesJson;
        this.llm = llm;
        this.llmProps = llmProps;
        this.props = props;
        this.json = json;
        this.tx = new TransactionTemplate(txManager);
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Async(AsyncConfig.LLM_EXECUTOR)
    public void processAsync(UUID pitchId) {
        process(pitchId);
    }

    public void process(UUID pitchId) {
        try {
            Job job = tx.execute(status -> prepare(pitchId));
            if (job == null) {
                return;
            }
            Outcome outcome = callModel(job);
            tx.executeWithoutResult(status -> finish(job, outcome));
        } catch (RuntimeException e) {
            log.error("Питч {}: сбой обработки", pitchId, e);
            markFailed(pitchId, "Внутренняя ошибка при генерации питча. Попробуйте ещё раз.");
        }
    }

    public void markFailed(UUID pitchId, String message) {
        tx.executeWithoutResult(status -> pitches.findById(pitchId)
                .filter(Pitch::isPending)
                .ifPresent(p -> p.fail(message, null, null, Times.now())));
    }

    private Job prepare(UUID pitchId) {
        Pitch pitch = pitches.findById(pitchId).orElse(null);
        if (pitch == null || !pitch.isPending()) {
            return null;
        }
        ProjectSnapshot snapshot = snapshots.find(pitch.getProjectId(), pitch.getProjectVersion())
                .orElseThrow(() -> new IllegalStateException("Нет снимка проекта " + pitch.getProjectId()
                        + " версии " + pitch.getProjectVersion()));
        PitchPromptBuilder.Prompt prompt = prompts.build(snapshot, pitch.getPromptVersion());
        return new Job(pitchId, snapshot, prompt, rawRequest(prompt));
    }

    private Outcome callModel(Job job) {
        String error = null;
        String raw = null;
        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            if (attempt > 1) {
                backoff();
            }
            raw = null;
            try {
                raw = llm.complete(job.prompt().system(), job.prompt().user(),
                        new LlmOptions(llmProps.maxTokens(), LlmOptions.PITCH));
                return new Outcome(parser.parse(raw), raw, null);
            } catch (LlmException e) {
                error = e.getMessage();
                log.warn("Питч {}: попытка {} из {}: модель: {}", job.pitchId(), attempt, MAX_ATTEMPTS, error);
            } catch (InvalidModelOutputException e) {
                error = "ответ модели не прошёл проверку (" + e.getMessage() + ")";
                log.warn("Питч {}: попытка {} из {}: {}", job.pitchId(), attempt, MAX_ATTEMPTS, error);
            }
        }
        return new Outcome(null, raw, error);
    }

    private void finish(Job job, Outcome outcome) {
        Pitch pitch = pitches.findById(job.pitchId()).orElse(null);
        if (pitch == null || !pitch.isPending()) {
            return;
        }
        Instant now = Times.now();
        List<String> team = PitchTemplate.teamLines(job.snapshot());
        if (outcome.slides() != null) {
            List<Slide> slides = PitchTemplate.withTeam(outcome.slides(), team);
            pitch.complete(slidesJson.write(slides), llm.modelName(), job.rawRequest(), outcome.raw(), now);
            log.info("Питч {}: готово, слайдов {}", job.pitchId(), slides.size());
            return;
        }
        if (props.fallbackOnError()) {
            List<Slide> slides = PitchTemplate.build(PitchTemplate.Facts.of(job.snapshot()));
            pitch.complete(slidesJson.write(slides), FALLBACK_MODEL, job.rawRequest(), outcome.raw(), now);
            log.warn("Питч {}: модель недоступна ({}), собран по шаблону", job.pitchId(), outcome.error());
            return;
        }
        pitch.fail("Не удалось сгенерировать питч: " + outcome.error() + ". Попробуйте ещё раз.",
                job.rawRequest(), outcome.raw(), now);
    }

    private String rawRequest(PitchPromptBuilder.Prompt prompt) {
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("model", llm.modelName());
        request.put("promptVersion", prompt.version());
        request.put("maxTokens", llmProps.maxTokens());
        request.put("system", prompt.system());
        request.put("user", prompt.user());
        try {
            return json.writeValueAsString(request);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    private void backoff() {
        Duration pause = llmProps.retryBackoff();
        if (pause.isZero() || pause.isNegative()) {
            return;
        }
        try {
            Thread.sleep(pause);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private record Job(UUID pitchId, ProjectSnapshot snapshot, PitchPromptBuilder.Prompt prompt, String rawRequest) {
    }

    private record Outcome(List<Slide> slides, String raw, String error) {
    }
}
