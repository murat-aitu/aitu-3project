package kz.astanait.incubator.project;

import java.util.Optional;
import java.util.UUID;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.common.Times;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Запись и чтение снимков версий проекта (таблица project_versions). */
@Component
public class ProjectSnapshots {

    private final ProjectVersionRepository versions;
    private final ObjectMapper objectMapper;

    public ProjectSnapshots(ProjectVersionRepository versions, ObjectMapper objectMapper) {
        this.versions = versions;
        this.objectMapper = objectMapper;
    }

    /** Сохраняет снимок текущей версии проекта, если его ещё нет. */
    @Transactional
    public void record(Project project) {
        if (versions.existsByProjectIdAndVersion(project.getId(), project.getVersion())) {
            return;
        }
        String payload = write(ProjectSnapshot.of(project));
        versions.save(new ProjectVersion(UUID.randomUUID(), project.getId(), project.getVersion(), payload,
                Times.now()));
    }

    @Transactional(readOnly = true)
    public Optional<ProjectSnapshot> find(UUID projectId, int version) {
        return versions.findByProjectIdAndVersion(projectId, version).map(v -> read(v.getPayload()));
    }

    private String write(ProjectSnapshot snapshot) {
        try {
            return objectMapper.writeValueAsString(snapshot);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Не удалось сохранить снимок проекта", e);
        }
    }

    private ProjectSnapshot read(String payload) {
        try {
            return objectMapper.readValue(payload, ProjectSnapshot.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Повреждён снимок проекта", e);
        }
    }
}
