package kz.astanait.incubator.project;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import kz.astanait.incubator.auth.CurrentUser;
import kz.astanait.incubator.project.dto.ProjectCreateRequest;
import kz.astanait.incubator.project.dto.ProjectResponse;
import kz.astanait.incubator.project.dto.ProjectUpdateRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects")
@Tag(name = "Проекты")
public class ProjectController {

    private final ProjectService projectService;
    private final CurrentUser currentUser;

    public ProjectController(ProjectService projectService, CurrentUser currentUser) {
        this.projectService = projectService;
        this.currentUser = currentUser;
    }

    @GetMapping
    @Operation(operationId = "listMyProjects", summary = "Мои проекты (владелец из токена), новые изменения сверху")
    public List<ProjectResponse> listMine() {
        return projectService.listMine(currentUser.get());
    }

    @PostMapping
    @Operation(operationId = "createProject", summary = "Создать проект (студент); version = 1")
    @ApiResponse(responseCode = "201", description = "Проект создан; Location: /api/v1/projects/{id}")
    public ResponseEntity<ProjectResponse> create(@Valid @RequestBody ProjectCreateRequest request) {
        ProjectResponse created = projectService.create(request, currentUser.get());
        return ResponseEntity.created(URI.create("/api/v1/projects/" + created.id())).body(created);
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getProject", summary = "Открыть проект: автор, ментор, эксперт или сотрудник")
    public ProjectResponse get(@PathVariable UUID id) {
        return projectService.get(id, currentUser.get());
    }

    @PutMapping("/{id}")
    @Operation(operationId = "updateProject", summary = "Изменить свой проект: частичное обновление, version + 1")
    public ProjectResponse update(@PathVariable UUID id, @Valid @RequestBody ProjectUpdateRequest request) {
        return projectService.update(id, request, currentUser.get());
    }
}
