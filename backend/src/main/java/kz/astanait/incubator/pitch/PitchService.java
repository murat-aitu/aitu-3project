package kz.astanait.incubator.pitch;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import kz.astanait.incubator.auth.AuthenticatedUser;
import kz.astanait.incubator.common.ApiException;
import kz.astanait.incubator.common.Times;
import kz.astanait.incubator.pitch.dto.PitchResponse;
import kz.astanait.incubator.project.Project;
import kz.astanait.incubator.project.ProjectService;
import kz.astanait.incubator.project.ProjectSnapshots;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Генерация питча (асинхронно, PitchProcessor), чтение и выгрузка PPTX из сохранённых слайдов. */
@Service
public class PitchService {

    private final PitchRepository pitches;
    private final ProjectService projectService;
    private final ProjectSnapshots snapshots;
    private final PitchProperties props;
    private final SlidesJson slidesJson;
    private final PptxRenderer renderer;
    private final ApplicationEventPublisher events;

    public PitchService(PitchRepository pitches, ProjectService projectService, ProjectSnapshots snapshots,
                        PitchProperties props, SlidesJson slidesJson, PptxRenderer renderer,
                        ApplicationEventPublisher events) {
        this.pitches = pitches;
        this.projectService = projectService;
        this.snapshots = snapshots;
        this.props = props;
        this.slidesJson = slidesJson;
        this.renderer = renderer;
        this.events = events;
    }

    /**
     * Запускает генерацию по текущей версии проекта. Если готовый питч этой версии уже есть и regenerate=false,
     * возвращает его без вызова модели (started=false, HTTP 200).
     */
    @Transactional
    public StartResult start(UUID projectId, boolean regenerate, AuthenticatedUser user) {
        Project project = projectService.requireOwnedForUpdate(projectId, user);
        Optional<Pitch> existing = pitches.findByProjectId(projectId);
        if (existing.isPresent()) {
            Pitch pitch = existing.get();
            if (pitch.isPending()) {
                throw ApiException.conflict("Питч этого проекта уже генерируется. Дождитесь результата.");
            }
            if (pitch.getStatus() == PitchStatus.DONE && pitch.getProjectVersion() == project.getVersion()
                    && !regenerate) {
                return new StartResult(toResponse(pitch), false);
            }
        }
        snapshots.record(project);
        Pitch pitch = existing.orElse(null);
        if (pitch == null) {
            pitch = Pitch.pending(UUID.randomUUID(), projectId, project.getVersion(), props.promptVersion(),
                    Times.now());
            pitches.save(pitch);
        } else {
            pitch.restart(project.getVersion(), props.promptVersion(), Times.now());
        }
        events.publishEvent(new PitchRequestedEvent(pitch.getId()));
        return new StartResult(toResponse(pitch), true);
    }

    @Transactional(readOnly = true)
    public PitchResponse get(UUID projectId, AuthenticatedUser user) {
        projectService.requireReadable(projectId, user);
        return toResponse(find(projectId));
    }

    /** PPTX собирается из сохранённых слайдов при каждом скачивании; модель не вызывается. */
    @Transactional(readOnly = true)
    public PitchFile file(UUID projectId, AuthenticatedUser user) {
        Project project = projectService.requireReadable(projectId, user);
        Pitch pitch = find(projectId);
        switch (pitch.getStatus()) {
            case PENDING -> throw ApiException.conflict("Питч ещё генерируется. Скачайте файл, когда статус станет DONE.");
            case FAILED -> throw ApiException.conflict("Генерация питча не удалась. Запустите её ещё раз.");
            case DONE -> {
                // файл можно собрать
            }
        }
        byte[] content = renderer.render(slidesJson.read(pitch.getSlidesJson()));
        return new PitchFile(fileName(project.getTitle(), pitch.getProjectVersion()), content);
    }

    private Pitch find(UUID projectId) {
        return pitches.findByProjectId(projectId)
                .orElseThrow(() -> ApiException.notFound("Питч для проекта ещё не создан."));
    }

    private PitchResponse toResponse(Pitch pitch) {
        List<Slide> slides = pitch.getStatus() == PitchStatus.DONE ? slidesJson.read(pitch.getSlidesJson()) : null;
        return PitchResponse.from(pitch, slides);
    }

    static String fileName(String title, int version) {
        String slug = title.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N}]+", "-").replaceAll("(^-+|-+$)", "");
        if (slug.length() > 60) {
            slug = slug.substring(0, 60).replaceAll("-+$", "");
        }
        return "pitch-" + (slug.isEmpty() ? "project" : slug) + "-v" + version + ".pptx";
    }

    /** @param started true, если запущена новая генерация (HTTP 202); false, если отдан готовый питч (200) */
    public record StartResult(PitchResponse pitch, boolean started) {
    }

    public record PitchFile(String fileName, byte[] content) {
    }
}
