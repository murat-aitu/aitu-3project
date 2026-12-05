package kz.astanait.incubator.evaluation;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import kz.astanait.incubator.auth.CurrentUser;
import kz.astanait.incubator.evaluation.dto.EvaluationResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "ИИ-экспертиза")
public class EvaluationController {

    private final EvaluationService evaluationService;
    private final CurrentUser currentUser;

    public EvaluationController(EvaluationService evaluationService, CurrentUser currentUser) {
        this.evaluationService = evaluationService;
        this.currentUser = currentUser;
    }

    @PostMapping("/projects/{projectId}/evaluations")
    @Operation(operationId = "startEvaluation", summary = "Запустить ИИ-экспертизу своего проекта",
            description = "Сразу возвращает 202 и оценку в статусе PENDING. Результат опрашивайте через "
                    + "GET /evaluations/{id}, пока статус PENDING. 409, если оценка проекта уже выполняется.")
    @ApiResponse(responseCode = "202", description = "Оценка запущена (PENDING); Location: /api/v1/evaluations/{id}")
    public ResponseEntity<EvaluationResponse> start(@PathVariable UUID projectId) {
        EvaluationResponse started = evaluationService.start(projectId, currentUser.get());
        return ResponseEntity.accepted()
                .location(URI.create("/api/v1/evaluations/" + started.id()))
                .body(started);
    }

    @GetMapping("/projects/{projectId}/evaluations")
    @Operation(operationId = "listEvaluations", summary = "История ИИ-оценок проекта, новые сверху")
    public List<EvaluationResponse> list(@PathVariable UUID projectId) {
        return evaluationService.list(projectId, currentUser.get());
    }

    @GetMapping("/evaluations/{id}")
    @Operation(operationId = "getEvaluation", summary = "Оценка по id (опрос статуса)")
    public EvaluationResponse get(@PathVariable UUID id) {
        return evaluationService.get(id, currentUser.get());
    }
}
