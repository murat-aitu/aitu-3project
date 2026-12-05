package kz.astanait.incubator.evaluation;

import java.util.Map;
import java.util.stream.Collectors;

import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.llm.ProjectPromptData;
import kz.astanait.incubator.llm.PromptLibrary;
import kz.astanait.incubator.llm.PromptTemplate;
import kz.astanait.incubator.project.ProjectSnapshot;
import org.springframework.stereotype.Component;

/** Собирает промпт экспертизы: критерии из конфигурации и данные проекта нужной версии. */
@Component
public class EvaluationPromptBuilder {

    private final PromptLibrary library;
    private final EvaluationProperties props;
    private final ObjectMapper json;

    public EvaluationPromptBuilder(PromptLibrary library, EvaluationProperties props, ObjectMapper json) {
        this.library = library;
        this.props = props;
        this.json = json;
    }

    public Prompt build(ProjectSnapshot snapshot, String promptVersion) {
        PromptTemplate template = library.get(promptVersion);
        Map<String, String> vars = Map.of(
                "criteria", criteriaText(),
                "criteria_keys", props.order().stream().map(CriterionKey::json).collect(Collectors.joining(", ")),
                "project", ProjectPromptData.json(json, snapshot));
        return new Prompt(template.name(), template.renderSystem(vars), template.renderUser(vars));
    }

    private String criteriaText() {
        int totalWeight = props.criteria().stream().mapToInt(EvaluationProperties.Criterion::weight).sum();
        return props.criteria().stream()
                .map(c -> "- " + c.key().json() + " — " + c.title()
                        + " (вес " + Math.round(c.weight() * 100.0 / totalWeight) + "%)"
                        + (c.description() == null || c.description().isBlank() ? "" : ": " + c.description().strip()))
                .collect(Collectors.joining("\n"));
    }

    public record Prompt(String version, String system, String user) {
    }
}
