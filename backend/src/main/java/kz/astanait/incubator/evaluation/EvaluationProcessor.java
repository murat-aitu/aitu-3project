package kz.astanait.incubator.evaluation;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.common.AsyncConfig;
import kz.astanait.incubator.common.Times;
import kz.astanait.incubator.evaluation.EvaluationResultParser.ParsedEvaluation;
import kz.astanait.incubator.llm.InvalidModelOutputException;
import kz.astanait.incubator.llm.LlmClient;
import kz.astanait.incubator.llm.LlmException;
import kz.astanait.incubator.llm.LlmOptions;
import kz.astanait.incubator.llm.LlmProperties;
import kz.astanait.incubator.project.ProjectRepository;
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
 * Обработка оценки: промпт по снимку нужной версии проекта, вызов модели (вне транзакции), проверка ответа,
 * один повтор при ошибке, запись результата и latestScore. Транзакции короткие и всегда новые
 * (REQUIRES_NEW): обработчик вызывается и из пула потоков, и из AFTER_COMMIT-слушателя.
 */
@Component
public class EvaluationProcessor {

    public static final String FALLBACK_MODEL = "fallback-cache";
    private static final Logger log = LoggerFactory.getLogger(EvaluationProcessor.class);
    private static final int MAX_ATTEMPTS = 2;

    private final EvaluationRepository evaluations;
    private final ProjectRepository projects;
    private final ProjectSnapshots snapshots;
    private final EvaluationPromptBuilder prompts;
    private final EvaluationResultParser parser;
    private final ScoreCalculator calculator;
    private final LlmClient llm;
    private final LlmProperties llmProps;
    private final EvaluationProperties props;
    private final ObjectMapper json;
    private final TransactionTemplate tx;

    public EvaluationProcessor(EvaluationRepository evaluations, ProjectRepository projects,
                               ProjectSnapshots snapshots, EvaluationPromptBuilder prompts,
                               EvaluationResultParser parser, ScoreCalculator calculator, LlmClient llm,
                               LlmProperties llmProps, EvaluationProperties props, ObjectMapper json,
                               PlatformTransactionManager txManager) {
        this.evaluations = evaluations;
        this.projects = projects;
        this.snapshots = snapshots;
        this.prompts = prompts;
        this.parser = parser;
        this.calculator = calculator;
        this.llm = llm;
        this.llmProps = llmProps;
        this.props = props;
        this.json = json;
        this.tx = new TransactionTemplate(txManager);
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Async(AsyncConfig.LLM_EXECUTOR)
    public void processAsync(UUID evaluationId) {
        process(evaluationId);
    }

    public void process(UUID evaluationId) {
        try {
            Job job = tx.execute(status -> prepare(evaluationId));
            if (job == null) {
                return;
            }
            Outcome outcome = callModel(job);
            tx.executeWithoutResult(status -> finish(job, outcome));
        } catch (RuntimeException e) {
            log.error("Оценка {}: сбой обработки", evaluationId, e);
            markFailed(evaluationId, "Внутренняя ошибка при обработке оценки. Попробуйте ещё раз.");
        }
    }

    /** Помечает ещё не завершённую оценку как FAILED. */
    public void markFailed(UUID evaluationId, String message) {
        tx.executeWithoutResult(status -> evaluations.findById(evaluationId)
                .filter(Evaluation::isPending)
                .ifPresent(e -> e.fail(message, null, null, Times.now())));
    }

    private Job prepare(UUID evaluationId) {
        Evaluation evaluation = evaluations.findById(evaluationId).orElse(null);
        if (evaluation == null || !evaluation.isPending()) {
            return null;
        }
        ProjectSnapshot snapshot = snapshots.find(evaluation.getProjectId(), evaluation.getProjectVersion())
                .orElseThrow(() -> new IllegalStateException("Нет снимка проекта " + evaluation.getProjectId()
                        + " версии " + evaluation.getProjectVersion()));
        EvaluationPromptBuilder.Prompt prompt = prompts.build(snapshot, evaluation.getPromptVersion());
        return new Job(evaluationId, evaluation.getProjectId(), prompt, rawRequest(prompt));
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
                        new LlmOptions(llmProps.maxTokens(), LlmOptions.EVALUATION));
                ParsedEvaluation parsed = parser.parse(raw);
                return new Outcome(parsed, raw, null);
            } catch (LlmException e) {
                error = e.getMessage();
                log.warn("Оценка {}: попытка {} из {}: модель: {}", job.evaluationId(), attempt, MAX_ATTEMPTS, error);
            } catch (InvalidModelOutputException e) {
                error = "ответ модели не прошёл проверку (" + e.getMessage() + ")";
                log.warn("Оценка {}: попытка {} из {}: {}", job.evaluationId(), attempt, MAX_ATTEMPTS, error);
            }
        }
        return new Outcome(null, raw, error);
    }

    private void finish(Job job, Outcome outcome) {
        Evaluation evaluation = evaluations.findById(job.evaluationId()).orElse(null);
        if (evaluation == null || !evaluation.isPending()) {
            return;
        }
        Instant now = Times.now();
        if (outcome.parsed() != null) {
            int total = calculator.total(outcome.parsed().criteria());
            evaluation.complete(outcome.parsed().criteria(), outcome.parsed().recommendations(), total,
                    llm.modelName(), job.rawRequest(), outcome.raw(), now);
            projects.updateLatestScore(job.projectId(), total);
            log.info("Оценка {}: готово, итоговый балл {}", job.evaluationId(), total);
            return;
        }
        if (props.fallbackOnError()) {
            Optional<Evaluation> cached = evaluations.findFirstByProjectIdAndSeedTrueAndStatusOrderByCreatedAtDesc(
                    job.projectId(), EvaluationStatus.DONE);
            if (cached.isPresent()) {
                Evaluation c = cached.get();
                evaluation.complete(c.getCriteria(), c.getRecommendations(), c.getTotalScore(), FALLBACK_MODEL,
                        job.rawRequest(), outcome.raw(), now);
                projects.updateLatestScore(job.projectId(), c.getTotalScore());
                log.warn("Оценка {}: модель недоступна ({}), выдан сохранённый результат", job.evaluationId(),
                        outcome.error());
                return;
            }
        }
        evaluation.fail("Не удалось получить ИИ-оценку: " + outcome.error() + ". Попробуйте ещё раз.",
                job.rawRequest(), outcome.raw(), now);
    }

    private String rawRequest(EvaluationPromptBuilder.Prompt prompt) {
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

    private record Job(UUID evaluationId, UUID projectId, EvaluationPromptBuilder.Prompt prompt, String rawRequest) {
    }

    private record Outcome(ParsedEvaluation parsed, String raw, String error) {
    }
}
