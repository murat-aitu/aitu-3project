package kz.astanait.incubator.common;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;

import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.evaluation.CriterionKey;
import kz.astanait.incubator.evaluation.CriterionScore;
import kz.astanait.incubator.evaluation.Evaluation;
import kz.astanait.incubator.evaluation.EvaluationRepository;
import kz.astanait.incubator.evaluation.EvaluationStatus;
import kz.astanait.incubator.project.Direction;
import kz.astanait.incubator.project.Project;
import kz.astanait.incubator.project.ProjectRepository;
import kz.astanait.incubator.project.ProjectSnapshots;
import kz.astanait.incubator.project.Stage;
import kz.astanait.incubator.project.TeamMember;
import kz.astanait.incubator.review.Comment;
import kz.astanait.incubator.review.CommentRepository;
import kz.astanait.incubator.review.ExpertReview;
import kz.astanait.incubator.review.ExpertReviewRepository;
import kz.astanait.incubator.user.Role;
import kz.astanait.incubator.user.User;
import kz.astanait.incubator.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Заполняет базу демо-данными из resources/demo/demo-data.json (перенос web/src/mocks/data.ts).
 * Идемпотентен: каждая запись вставляется, только если записи с её фиксированным UUID ещё нет.
 */
@Component
@Profile({"dev", "demo"})
public class DemoDataLoader implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataLoader.class);
    private static final String RESOURCE = "demo/demo-data.json";

    private final ObjectMapper objectMapper;
    private final TransactionTemplate tx;
    private final UserRepository users;
    private final ProjectRepository projects;
    private final ProjectSnapshots snapshots;
    private final EvaluationRepository evaluations;
    private final CommentRepository comments;
    private final ExpertReviewRepository reviews;

    public DemoDataLoader(ObjectMapper objectMapper, TransactionTemplate tx, UserRepository users,
                          ProjectRepository projects, ProjectSnapshots snapshots,
                          EvaluationRepository evaluations, CommentRepository comments,
                          ExpertReviewRepository reviews) {
        this.objectMapper = objectMapper;
        this.tx = tx;
        this.users = users;
        this.projects = projects;
        this.snapshots = snapshots;
        this.evaluations = evaluations;
        this.comments = comments;
        this.reviews = reviews;
    }

    @Override
    public void run(ApplicationArguments args) {
        DemoData data = read();
        tx.executeWithoutResult(status -> {
            int createdUsers = loadUsers(data);
            int createdProjects = loadProjects(data);
            int createdEvaluations = loadEvaluations(data);
            int createdComments = loadComments(data);
            int createdReviews = loadReviews(data);
            log.info("Демо-данные: добавлено пользователей {}, проектов {}, оценок {}, комментариев {}, заключений {}",
                    createdUsers, createdProjects, createdEvaluations, createdComments, createdReviews);
        });
    }

    private DemoData read() {
        try (InputStream in = new ClassPathResource(RESOURCE).getInputStream()) {
            return objectMapper.readValue(in, DemoData.class);
        } catch (IOException e) {
            throw new IllegalStateException("Не удалось прочитать " + RESOURCE, e);
        }
    }

    private int loadUsers(DemoData data) {
        int created = 0;
        for (DemoData.DemoUser u : data.users()) {
            var id = data.uuid(u.id());
            if (users.existsById(id)) {
                continue;
            }
            users.save(new User(id, u.id(), u.fullName(), u.email(), Role.valueOf(u.role()), u.school(), u.course(),
                    Times.now()));
            created++;
        }
        return created;
    }

    private int loadProjects(DemoData data) {
        int created = 0;
        for (DemoData.DemoProject p : data.projects()) {
            var id = data.uuid(p.id());
            if (projects.existsById(id)) {
                continue;
            }
            List<TeamMember> team = p.team().stream()
                    .map(m -> new TeamMember(data.uuid(m.userId()), m.fullName(), m.roleInTeam()))
                    .toList();
            Project project = new Project(id, data.uuid(p.ownerId()), p.title(), Direction.valueOf(p.direction()),
                    Stage.valueOf(p.stage()), p.problem(), p.solution(), p.market(), p.businessModel(),
                    p.competitors(), team, p.version(), p.openForInvestors(), p.latestScore(), p.school(),
                    p.createdAt(), p.updatedAt());
            projects.save(project);
            // Снимок текущей версии: ИИ-экспертиза демо-проекта строится по нему.
            snapshots.record(project);
            created++;
        }
        return created;
    }

    /** Демо-оценки помечены seed: это история проекта и запасной результат (evaluation.fallback-on-error). */
    private int loadEvaluations(DemoData data) {
        int created = 0;
        for (DemoData.DemoEvaluation e : data.evaluations()) {
            var id = data.uuid(e.id());
            if (evaluations.existsById(id)) {
                continue;
            }
            if (!EvaluationStatus.DONE.name().equals(e.status())) {
                throw new IllegalStateException("Демо-оценка " + e.id() + ": поддерживаются только DONE");
            }
            List<CriterionScore> criteria = e.criteria().stream()
                    .map(c -> new CriterionScore(CriterionKey.fromJson(c.key()).orElseThrow(
                            () -> new IllegalStateException("Демо-оценка " + e.id() + ": неизвестный критерий " + c.key())),
                            c.score(), c.rationale()))
                    .toList();
            evaluations.save(Evaluation.seedDone(id, data.uuid(e.projectId()), e.projectVersion(), e.createdAt(),
                    criteria, e.recommendations(), e.totalScore(), e.modelVersion(), e.promptVersion()));
            created++;
        }
        return created;
    }

    private int loadComments(DemoData data) {
        int created = 0;
        for (DemoData.DemoComment c : data.comments()) {
            var id = data.uuid(c.id());
            if (comments.existsById(id)) {
                continue;
            }
            comments.save(new Comment(id, data.uuid(c.projectId()), data.uuid(c.authorId()), c.text(), c.createdAt()));
            created++;
        }
        return created;
    }

    private int loadReviews(DemoData data) {
        int created = 0;
        for (DemoData.DemoReview r : data.expertReviews()) {
            var id = data.uuid(r.id());
            var projectId = data.uuid(r.projectId());
            if (reviews.existsById(id) || reviews.findByProjectId(projectId).isPresent()) {
                continue;
            }
            reviews.save(new ExpertReview(id, projectId, data.uuid(r.mentorId()), r.conclusion(), r.finalScore(),
                    r.createdAt()));
            created++;
        }
        return created;
    }
}
