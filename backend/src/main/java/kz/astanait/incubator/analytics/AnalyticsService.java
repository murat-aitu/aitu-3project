package kz.astanait.incubator.analytics;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import kz.astanait.incubator.analytics.dto.AnalyticsSummary;
import kz.astanait.incubator.auth.AuthenticatedUser;
import kz.astanait.incubator.common.ApiException;
import kz.astanait.incubator.project.Project;
import kz.astanait.incubator.project.ProjectMapper;
import kz.astanait.incubator.project.ProjectRepository;
import kz.astanait.incubator.project.Stage;
import kz.astanait.incubator.project.TeamMember;
import kz.astanait.incubator.user.Role;
import kz.astanait.incubator.user.User;
import kz.astanait.incubator.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Сводка для руководства. Для объёмов пилота (сотни проектов) считается в памяти за один проход;
 * при росте базы заменить на агрегатные SQL-запросы.
 */
@Service
public class AnalyticsService {

    static final String NO_SCHOOL = "Не указана";
    private static final Set<Role> STAFF = EnumSet.of(Role.MANAGEMENT, Role.COMMERCIALIZATION, Role.ADMIN);

    private final ProjectRepository projects;
    private final ProjectMapper mapper;
    private final UserRepository users;

    public AnalyticsService(ProjectRepository projects, ProjectMapper mapper, UserRepository users) {
        this.projects = projects;
        this.mapper = mapper;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public AnalyticsSummary summary(AuthenticatedUser user) {
        if (!STAFF.contains(user.role())) {
            throw ApiException.forbidden(
                    "Аналитика доступна руководству, подразделению коммерциализации и администратору.");
        }
        List<Project> all = projects.findAll();
        Map<UUID, Integer> expertScores = mapper.expertScores(all);
        List<Integer> scores = all.stream()
                .map(p -> ProjectMapper.effectiveScore(p.getLatestScore(), expertScores.get(p.getId())))
                .filter(Objects::nonNull)
                .toList();
        return new AnalyticsSummary(all.size(), countStudents(all), average(scores), byStage(all), bySchool(all));
    }

    static Double average(List<Integer> scores) {
        if (scores.isEmpty()) {
            return null;
        }
        long sum = scores.stream().mapToLong(Integer::longValue).sum();
        return BigDecimal.valueOf(sum)
                .divide(BigDecimal.valueOf(scores.size()), 1, RoundingMode.HALF_UP)
                .doubleValue();
    }

    private static Map<Stage, Long> byStage(List<Project> all) {
        Map<Stage, Long> counts = new EnumMap<>(Stage.class);
        for (Stage stage : Stage.values()) {
            counts.put(stage, 0L);
        }
        all.forEach(p -> counts.merge(p.getStage(), 1L, Long::sum));
        return counts;
    }

    /** Больше проектов — выше; при равенстве по алфавиту, чтобы порядок был стабильным. */
    private static Map<String, Long> bySchool(List<Project> all) {
        Map<String, Long> counts = all.stream().collect(Collectors.groupingBy(
                p -> p.getSchool() == null || p.getSchool().isBlank() ? NO_SCHOOL : p.getSchool(),
                Collectors.counting()));
        Map<String, Long> sorted = new LinkedHashMap<>();
        counts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()))
                .forEach(e -> sorted.put(e.getKey(), e.getValue()));
        return sorted;
    }

    /** Авторы проектов и участники команд, привязанные к учётной записи студента. */
    private long countStudents(List<Project> all) {
        Set<UUID> ids = new HashSet<>();
        for (Project p : all) {
            ids.add(p.getOwnerId());
            p.getTeam().stream().map(TeamMember::getUserId).filter(Objects::nonNull).forEach(ids::add);
        }
        return users.findAllById(ids).stream()
                .map(User::getRole)
                .filter(Role.STUDENT::equals)
                .count();
    }
}
