package kz.astanait.incubator.review;

import java.util.List;
import java.util.UUID;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import kz.astanait.incubator.auth.CurrentUser;
import kz.astanait.incubator.project.dto.ProjectResponse;
import kz.astanait.incubator.review.dto.CommentRequest;
import kz.astanait.incubator.review.dto.CommentResponse;
import kz.astanait.incubator.review.dto.ExpertReviewRequest;
import kz.astanait.incubator.review.dto.ExpertReviewResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Кабинет ментора")
public class ReviewController {

    private final ReviewService reviewService;
    private final CurrentUser currentUser;

    public ReviewController(ReviewService reviewService, CurrentUser currentUser) {
        this.reviewService = reviewService;
        this.currentUser = currentUser;
    }

    @GetMapping("/mentor/queue")
    @Operation(operationId = "mentorQueue",
            summary = "Очередь ментора: проекты с готовой ИИ-оценкой без экспертного заключения")
    public List<ProjectResponse> queue() {
        return reviewService.queue(currentUser.get());
    }

    @GetMapping("/projects/{projectId}/comments")
    @Operation(operationId = "listComments", summary = "Комментарии к проекту, по времени")
    public List<CommentResponse> comments(@PathVariable UUID projectId) {
        return reviewService.listComments(projectId, currentUser.get());
    }

    @PostMapping("/projects/{projectId}/comments")
    @Operation(operationId = "addComment", summary = "Добавить комментарий (ментор, эксперт)")
    @ApiResponse(responseCode = "201", description = "Комментарий добавлен")
    public ResponseEntity<CommentResponse> addComment(@PathVariable UUID projectId,
                                                      @Valid @RequestBody CommentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reviewService.addComment(projectId, request, currentUser.get()));
    }

    @GetMapping("/projects/{projectId}/expert-review")
    @Operation(operationId = "getExpertReview",
            summary = "Экспертное заключение по проекту; 404, если его ещё нет")
    public ExpertReviewResponse review(@PathVariable UUID projectId) {
        return reviewService.getReview(projectId, currentUser.get());
    }

    @PostMapping("/projects/{projectId}/expert-review")
    @Operation(operationId = "submitExpertReview",
            summary = "Отправить заключение (ментор, эксперт): 201 при создании, 200 при обновлении",
            description = "Одно заключение на проект: повторная отправка обновляет его. Финальный балл "
                    + "заключения имеет приоритет над ИИ-оценкой: он становится effectiveScore проекта.")
    @ApiResponse(responseCode = "201", description = "Заключение создано")
    @ApiResponse(responseCode = "200", description = "Заключение обновлено")
    public ResponseEntity<ExpertReviewResponse> submitReview(@PathVariable UUID projectId,
                                                             @Valid @RequestBody ExpertReviewRequest request) {
        ReviewService.ReviewResult result = reviewService.submitReview(projectId, request, currentUser.get());
        return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK).body(result.review());
    }
}
