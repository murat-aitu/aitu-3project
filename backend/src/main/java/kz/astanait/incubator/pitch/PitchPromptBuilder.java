package kz.astanait.incubator.pitch;

import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.llm.ProjectPromptData;
import kz.astanait.incubator.llm.PromptLibrary;
import kz.astanait.incubator.llm.PromptTemplate;
import kz.astanait.incubator.project.ProjectSnapshot;
import org.springframework.stereotype.Component;

/** Промпт генерации питча по снимку нужной версии проекта. */
@Component
public class PitchPromptBuilder {

    private final PromptLibrary library;
    private final ObjectMapper json;

    public PitchPromptBuilder(PromptLibrary library, ObjectMapper json) {
        this.library = library;
        this.json = json;
    }

    public Prompt build(ProjectSnapshot snapshot, String promptVersion) {
        PromptTemplate template = library.get(promptVersion);
        Map<String, String> vars = Map.of("project", ProjectPromptData.json(json, snapshot));
        return new Prompt(template.name(), template.renderSystem(vars), template.renderUser(vars));
    }

    public record Prompt(String version, String system, String user) {
    }
}
