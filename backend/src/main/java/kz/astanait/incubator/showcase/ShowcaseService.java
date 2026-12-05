package kz.astanait.incubator.showcase;

import java.util.Comparator;
import java.util.List;

import kz.astanait.incubator.project.Direction;
import kz.astanait.incubator.project.ProjectMapper;
import kz.astanait.incubator.project.ProjectRepository;
import kz.astanait.incubator.project.Stage;
import kz.astanait.incubator.project.dto.ProjectResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Витрина проектов: фильтры по направлению, стадии и итоговому баллу (effectiveScore). */
@Service
public class ShowcaseService {

    private static final Comparator<ProjectResponse> BEST_FIRST = Comparator.comparing(
            ProjectResponse::effectiveScore, Comparator.nullsLast(Comparator.reverseOrder()));

    private final ProjectRepository projects;
    private final ProjectMapper mapper;

    public ShowcaseService(ProjectRepository projects, ProjectMapper mapper) {
        this.projects = projects;
        this.mapper = mapper;
    }

    /**
     * minScore сравнивается с effectiveScore: заключение ментора важнее ИИ-оценки; проект без оценок
     * считается как 0 (как в моке). Сортировка: лучший балл первым, при равенстве свежие изменения выше.
     */
    @Transactional(readOnly = true)
    public List<ProjectResponse> search(Direction direction, Stage stage, Integer minScore) {
        return mapper.toResponses(projects.findForShowcase(direction, stage)).stream()
                .filter(p -> minScore == null
                        || (p.effectiveScore() == null ? 0 : p.effectiveScore()) >= minScore)
                .sorted(BEST_FIRST)
                .toList();
    }
}
