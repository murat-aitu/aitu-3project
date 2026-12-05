package kz.astanait.incubator.project;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import kz.astanait.incubator.auth.AuthenticatedUser;
import kz.astanait.incubator.common.ApiException;
import kz.astanait.incubator.common.Times;
import kz.astanait.incubator.project.dto.ProjectCreateRequest;
import kz.astanait.incubator.project.dto.ProjectResponse;
import kz.astanait.incubator.project.dto.ProjectUpdateRequest;
import kz.astanait.incubator.project.dto.TeamMemberDto;
import kz.astanait.incubator.user.UserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Проекты: создание, частичное обновление с версиями, проверка прав чтения и владения. */
@Service
@Transactional
public class ProjectService {

    private final ProjectRepository projects;
    private final ProjectSnapshots snapshots;
    private final ProjectMapper mapper;
    private final UserService userService;

    public ProjectService(ProjectRepository projects, ProjectSnapshots snapshots, ProjectMapper mapper,
                          UserService userService) {
        this.projects = projects;
        this.snapshots = snapshots;
        this.mapper = mapper;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> listMine(AuthenticatedUser user) {
        return mapper.toResponses(projects.findByOwnerIdOrderByUpdatedAtDesc(user.id()));
    }

    @Transactional(readOnly = true)
    public ProjectResponse get(UUID projectId, AuthenticatedUser user) {
        return mapper.toResponse(requireReadable(projectId, user));
    }

    public ProjectResponse create(ProjectCreateRequest req, AuthenticatedUser user) {
        Instant now = Times.now();
        String school = req.school() != null && !req.school().isBlank()
                ? req.school().trim()
                : userService.getEntity(user.id()).getSchool();
        List<TeamMember> team = req.team() == null ? List.of()
                : req.team().stream().map(TeamMemberDto::toEntity).toList();
        Project project = new Project(UUID.randomUUID(), user.id(), req.title().trim(), req.direction(),
                req.stage() == null ? Stage.IDEA : req.stage(), trim(req.problem()), trim(req.solution()),
                trim(req.market()), trim(req.businessModel()), trim(req.competitors()), team, 1,
                Boolean.TRUE.equals(req.openForInvestors()), null, school, now, now);
        projects.save(project);
        snapshots.record(project);
        return ProjectMapper.toResponse(project, null);
    }

    public ProjectResponse update(UUID projectId, ProjectUpdateRequest req, AuthenticatedUser user) {
        Project project = requireOwned(projectId, user);
        if (req.title() != null) {
            project.changeTitle(req.title().trim());
        }
        if (req.direction() != null) {
            project.changeDirection(req.direction());
        }
        if (req.stage() != null) {
            project.changeStage(req.stage());
        }
        if (req.problem() != null) {
            project.changeProblem(req.problem().trim());
        }
        if (req.solution() != null) {
            project.changeSolution(req.solution().trim());
        }
        if (req.market() != null) {
            project.changeMarket(req.market().trim());
        }
        if (req.businessModel() != null) {
            project.changeBusinessModel(req.businessModel().trim());
        }
        if (req.competitors() != null) {
            project.changeCompetitors(req.competitors().trim());
        }
        if (req.team() != null) {
            project.replaceTeam(req.team().stream().map(TeamMemberDto::toEntity).toList());
        }
        if (req.openForInvestors() != null) {
            project.changeOpenForInvestors(req.openForInvestors());
        }
        if (req.school() != null) {
            project.changeSchool(req.school().isBlank() ? null : req.school().trim());
        }
        project.markEdited(Times.now());
        projects.flush();
        snapshots.record(project);
        return mapper.toResponse(project);
    }

    /** Проект, который пользователь может читать: свой или любой для ментора, эксперта и сотрудников. */
    @Transactional(readOnly = true)
    public Project requireReadable(UUID projectId, AuthenticatedUser user) {
        Project project = find(projectId);
        if (!project.isOwnedBy(user.id()) && !user.role().canReadAnyProject()) {
            throw ApiException.forbidden("Это чужой проект: его видят только автор, менторы и сотрудники.");
        }
        return project;
    }

    /** Проект, который пользователь может менять: только автор. */
    public Project requireOwned(UUID projectId, AuthenticatedUser user) {
        return checkOwner(find(projectId), user);
    }

    /** То же, но с блокировкой строки: для запуска оценки и генерации питча без гонок. */
    public Project requireOwnedForUpdate(UUID projectId, AuthenticatedUser user) {
        Project project = projects.findByIdForUpdate(projectId).orElseThrow(ProjectService::notFound);
        return checkOwner(project, user);
    }

    @Transactional(readOnly = true)
    public Project find(UUID projectId) {
        return projects.findById(projectId).orElseThrow(ProjectService::notFound);
    }

    /** Блокирует строку проекта до конца транзакции (без проверки владельца: права проверяет вызывающий). */
    public Project lockForUpdate(UUID projectId) {
        return projects.findByIdForUpdate(projectId).orElseThrow(ProjectService::notFound);
    }

    private static Project checkOwner(Project project, AuthenticatedUser user) {
        if (!project.isOwnedBy(user.id())) {
            throw ApiException.forbidden("Изменять проект и запускать по нему ИИ может только его автор.");
        }
        return project;
    }

    private static ApiException notFound() {
        return ApiException.notFound("Проект не найден.");
    }

    private static String trim(String value) {
        return value == null ? "" : value.trim();
    }
}
