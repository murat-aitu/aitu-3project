package kz.astanait.incubator.review;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import kz.astanait.incubator.auth.AuthenticatedUser;
import kz.astanait.incubator.common.ApiException;
import kz.astanait.incubator.common.Times;
import kz.astanait.incubator.project.ProjectMapper;
import kz.astanait.incubator.project.ProjectRepository;
import kz.astanait.incubator.project.ProjectService;
import kz.astanait.incubator.project.dto.ProjectResponse;
import kz.astanait.incubator.review.dto.CommentRequest;
import kz.astanait.incubator.review.dto.CommentResponse;
import kz.astanait.incubator.review.dto.ExpertReviewRequest;
import kz.astanait.incubator.review.dto.ExpertReviewResponse;
import kz.astanait.incubator.user.User;
import kz.astanait.incubator.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Кабинет ментора: очередь проектов, комментарии и экспертное заключение.
 * Писать могут только ментор и эксперт; читать — они, сотрудники и автор проекта.
 */
@Service
public class ReviewService {

    private final ProjectService projectService;
    private final ProjectRepository projects;
    private final ProjectMapper mapper;
    private final CommentRepository comments;
    private final ExpertReviewRepository reviews;
    private final UserRepository users;

    public ReviewService(ProjectService projectService, ProjectRepository projects, ProjectMapper mapper,
                         CommentRepository comments, ExpertReviewRepository reviews, UserRepository users) {
        this.projectService = projectService;
        this.projects = projects;
        this.mapper = mapper;
        this.comments = comments;
        this.reviews = reviews;
        this.users = users;
    }

    /** Проекты, у которых есть готовая ИИ-оценка, но ещё нет заключения; дольше ждущие первыми. */
    @Transactional(readOnly = true)
    public List<ProjectResponse> queue(AuthenticatedUser user) {
        requireReviewer(user);
        return mapper.toResponses(projects.findMentorQueue());
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> listComments(UUID projectId, AuthenticatedUser user) {
        projectService.requireReadable(projectId, user);
        List<Comment> list = comments.findByProjectIdOrderByCreatedAtAsc(projectId);
        Map<UUID, String> names = users.findAllById(list.stream().map(Comment::getAuthorId).distinct().toList())
                .stream()
                .collect(Collectors.toMap(User::getId, User::getFullName));
        return list.stream().map(c -> CommentResponse.from(c, names.get(c.getAuthorId()))).toList();
    }

    @Transactional
    public CommentResponse addComment(UUID projectId, CommentRequest request, AuthenticatedUser user) {
        requireReviewer(user);
        projectService.find(projectId);
        Comment comment = new Comment(UUID.randomUUID(), projectId, user.id(), request.text().strip(), Times.now());
        comments.save(comment);
        return CommentResponse.from(comment, user.fullName());
    }

    @Transactional(readOnly = true)
    public ExpertReviewResponse getReview(UUID projectId, AuthenticatedUser user) {
        projectService.requireReadable(projectId, user);
        return reviews.findByProjectId(projectId)
                .map(ExpertReviewResponse::from)
                .orElseThrow(() -> ApiException.notFound("Экспертного заключения по проекту пока нет."));
    }

    /** Одно заключение на проект: первая отправка создаёт его, повторная обновляет. */
    @Transactional
    public ReviewResult submitReview(UUID projectId, ExpertReviewRequest request, AuthenticatedUser user) {
        requireReviewer(user);
        // Блокировка строки проекта: два одновременных заключения не нарушат уникальность.
        projectService.lockForUpdate(projectId);
        String conclusion = request.conclusion().strip();
        return reviews.findByProjectId(projectId)
                .map(existing -> {
                    existing.revise(user.id(), conclusion, request.finalScore(), Times.now());
                    return new ReviewResult(ExpertReviewResponse.from(existing), false);
                })
                .orElseGet(() -> {
                    ExpertReview created = new ExpertReview(UUID.randomUUID(), projectId, user.id(), conclusion,
                            request.finalScore(), Times.now());
                    reviews.save(created);
                    return new ReviewResult(ExpertReviewResponse.from(created), true);
                });
    }

    private static void requireReviewer(AuthenticatedUser user) {
        if (!user.role().isReviewer()) {
            throw ApiException.forbidden("Это действие доступно только ментору или эксперту.");
        }
    }

    /** @param created true, если заключение создано, false, если обновлено */
    public record ReviewResult(ExpertReviewResponse review, boolean created) {
    }
}
