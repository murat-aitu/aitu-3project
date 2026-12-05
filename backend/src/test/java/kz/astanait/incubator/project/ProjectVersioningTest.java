package kz.astanait.incubator.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import kz.astanait.incubator.auth.AuthenticatedUser;
import kz.astanait.incubator.common.ApiException;
import kz.astanait.incubator.project.dto.ProjectResponse;
import kz.astanait.incubator.project.dto.ProjectUpdateRequest;
import kz.astanait.incubator.user.Role;
import kz.astanait.incubator.user.UserService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

/** Unit: номер версии проекта растёт на каждом сохранении, снимок пишется на новую версию. */
class ProjectVersioningTest {

    private final UUID ownerId = UUID.randomUUID();
    private final AuthenticatedUser owner = new AuthenticatedUser(ownerId, "Автор", Role.STUDENT);

    @Test
    void markEditedIncrementsVersionByOne() {
        Project p = project();
        Instant later = Instant.parse("2026-12-05T10:00:00Z");

        p.markEdited(later);
        assertThat(p.getVersion()).isEqualTo(2);
        assertThat(p.getUpdatedAt()).isEqualTo(later);

        p.markEdited(later);
        assertThat(p.getVersion()).isEqualTo(3);
    }

    @Test
    void updateAppliesOnlyGivenFieldsBumpsVersionAndRecordsSnapshot() {
        Project p = project();
        ProjectRepository repo = mock(ProjectRepository.class);
        ProjectSnapshots snapshots = mock(ProjectSnapshots.class);
        ProjectMapper mapper = mock(ProjectMapper.class);
        when(repo.findById(p.getId())).thenReturn(Optional.of(p));
        when(mapper.toResponse(any(Project.class)))
                .thenAnswer(inv -> ProjectMapper.toResponse(inv.getArgument(0), null));
        ProjectService service = new ProjectService(repo, snapshots, mapper, mock(UserService.class));

        ProjectResponse result = service.update(p.getId(), titleOnly("Новое название"), owner);

        assertThat(result.version()).isEqualTo(2);
        assertThat(result.title()).isEqualTo("Новое название");
        assertThat(result.problem()).isEqualTo("Проблема студентов описана подробно.");
        ArgumentCaptor<Project> captured = ArgumentCaptor.forClass(Project.class);
        verify(snapshots).record(captured.capture());
        assertThat(captured.getValue().getVersion()).isEqualTo(2);
    }

    @Test
    void updateByNonOwnerIsForbiddenAndKeepsVersion() {
        Project p = project();
        ProjectRepository repo = mock(ProjectRepository.class);
        when(repo.findById(p.getId())).thenReturn(Optional.of(p));
        ProjectService service = new ProjectService(repo, mock(ProjectSnapshots.class), mock(ProjectMapper.class),
                mock(UserService.class));
        AuthenticatedUser stranger = new AuthenticatedUser(UUID.randomUUID(), "Другой", Role.STUDENT);

        assertThatThrownBy(() -> service.update(p.getId(), titleOnly("X"), stranger))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("только его автор");
        assertThat(p.getVersion()).isEqualTo(1);
    }

    private static ProjectUpdateRequest titleOnly(String title) {
        return new ProjectUpdateRequest(title, null, null, null, null, null, null, null, null, null, null);
    }

    private Project project() {
        Instant created = Instant.parse("2026-12-01T09:00:00Z");
        return new Project(UUID.randomUUID(), ownerId, "Проект", Direction.AI, Stage.IDEA,
                "Проблема студентов описана подробно.", "Решение описано подробно и понятно.",
                "Рынок студентов вузов Казахстана.", "", "", List.of(), 1, false, null, null, created, created);
    }
}
