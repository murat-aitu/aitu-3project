package kz.astanait.incubator.common;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;

import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.project.Direction;
import kz.astanait.incubator.project.Project;
import kz.astanait.incubator.project.ProjectRepository;
import kz.astanait.incubator.project.ProjectSnapshots;
import kz.astanait.incubator.project.Stage;
import kz.astanait.incubator.project.TeamMember;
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

    public DemoDataLoader(ObjectMapper objectMapper, TransactionTemplate tx, UserRepository users,
                          ProjectRepository projects, ProjectSnapshots snapshots) {
        this.objectMapper = objectMapper;
        this.tx = tx;
        this.users = users;
        this.projects = projects;
        this.snapshots = snapshots;
    }

    @Override
    public void run(ApplicationArguments args) {
        DemoData data = read();
        tx.executeWithoutResult(status -> {
            int createdUsers = loadUsers(data);
            int createdProjects = loadProjects(data);
            log.info("Демо-данные: добавлено пользователей {}, проектов {}", createdUsers, createdProjects);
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
}
