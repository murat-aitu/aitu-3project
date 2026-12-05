package kz.astanait.incubator.evaluation;

import java.util.List;
import java.util.UUID;

import kz.astanait.incubator.auth.AuthenticatedUser;
import kz.astanait.incubator.common.ApiException;
import kz.astanait.incubator.common.Times;
import kz.astanait.incubator.evaluation.dto.EvaluationResponse;
import kz.astanait.incubator.project.Project;
import kz.astanait.incubator.project.ProjectService;
import kz.astanait.incubator.project.ProjectSnapshots;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Запуск ИИ-экспертизы и чтение истории оценок. Сама обработка асинхронная: EvaluationProcessor. */
@Service
public class EvaluationService {

    private final EvaluationRepository evaluations;
    private final ProjectService projectService;
    private final ProjectSnapshots snapshots;
    private final EvaluationProperties props;
    private final ApplicationEventPublisher events;

    public EvaluationService(EvaluationRepository evaluations, ProjectService projectService,
                             ProjectSnapshots snapshots, EvaluationProperties props,
                             ApplicationEventPublisher events) {
        this.evaluations = evaluations;
        this.projectService = projectService;
        this.snapshots = snapshots;
        this.props = props;
        this.events = events;
    }

    /** Создаёт оценку PENDING на текущей версии проекта; модель вызывается после коммита в отдельном потоке. */
    @Transactional
    public EvaluationResponse start(UUID projectId, AuthenticatedUser user) {
        // Блокировка строки проекта: два одновременных запуска не создадут две PENDING-оценки.
        Project project = projectService.requireOwnedForUpdate(projectId, user);
        if (evaluations.existsByProjectIdAndStatus(projectId, EvaluationStatus.PENDING)) {
            throw ApiException.conflict("Экспертиза этого проекта уже выполняется. Дождитесь результата.");
        }
        snapshots.record(project);
        Evaluation evaluation = Evaluation.pending(UUID.randomUUID(), projectId, project.getVersion(),
                props.promptVersion(), Times.now());
        evaluations.save(evaluation);
        events.publishEvent(new EvaluationRequestedEvent(evaluation.getId()));
        return EvaluationResponse.from(evaluation);
    }

    /** История оценок проекта, новые сверху. */
    @Transactional(readOnly = true)
    public List<EvaluationResponse> list(UUID projectId, AuthenticatedUser user) {
        projectService.requireReadable(projectId, user);
        return evaluations.findByProjectIdOrderByCreatedAtDesc(projectId).stream()
                .map(EvaluationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public EvaluationResponse get(UUID evaluationId, AuthenticatedUser user) {
        Evaluation evaluation = evaluations.findById(evaluationId)
                .orElseThrow(() -> ApiException.notFound("Оценка не найдена."));
        projectService.requireReadable(evaluation.getProjectId(), user);
        return EvaluationResponse.from(evaluation);
    }
}
