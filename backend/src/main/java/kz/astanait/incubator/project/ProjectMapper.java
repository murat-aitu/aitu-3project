package kz.astanait.incubator.project;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import kz.astanait.incubator.project.dto.ProjectResponse;
import kz.astanait.incubator.project.dto.TeamMemberDto;
import kz.astanait.incubator.review.ExpertReview;
import kz.astanait.incubator.review.ExpertReviewRepository;
import org.springframework.stereotype.Component;

/**
 * Project -> ProjectResponse с expertScore и effectiveScore.
 * Вызывать внутри транзакции: команда проекта загружается лениво.
 */
@Component
public class ProjectMapper {

    private final ExpertReviewRepository reviews;

    public ProjectMapper(ExpertReviewRepository reviews) {
        this.reviews = reviews;
    }

    public ProjectResponse toResponse(Project project) {
        Integer expertScore = reviews.findByProjectId(project.getId())
                .map(ExpertReview::getFinalScore)
                .orElse(null);
        return toResponse(project, expertScore);
    }

    public List<ProjectResponse> toResponses(List<Project> projects) {
        Map<UUID, Integer> expertScores = expertScores(projects);
        return projects.stream()
                .map(p -> toResponse(p, expertScores.get(p.getId())))
                .toList();
    }

    public Map<UUID, Integer> expertScores(List<Project> projects) {
        if (projects.isEmpty()) {
            return Map.of();
        }
        List<UUID> ids = projects.stream().map(Project::getId).toList();
        return reviews.findByProjectIdIn(ids).stream()
                .collect(Collectors.toMap(ExpertReview::getProjectId, ExpertReview::getFinalScore));
    }

    /** Итоговый балл для витрины и аналитики: заключение ментора важнее ИИ-оценки. */
    public static Integer effectiveScore(Integer latestScore, Integer expertScore) {
        return expertScore != null ? expertScore : latestScore;
    }

    public static ProjectResponse toResponse(Project p, Integer expertScore) {
        List<TeamMemberDto> team = p.getTeam().stream().map(TeamMemberDto::from).toList();
        return new ProjectResponse(p.getId(), p.getOwnerId(), p.getTitle(), p.getDirection(), p.getStage(),
                p.getProblem(), p.getSolution(), p.getMarket(), p.getBusinessModel(), p.getCompetitors(), team,
                p.getVersion(), p.getCreatedAt(), p.getUpdatedAt(), p.isOpenForInvestors(), p.getLatestScore(),
                p.getSchool(), expertScore, effectiveScore(p.getLatestScore(), expertScore));
    }
}
