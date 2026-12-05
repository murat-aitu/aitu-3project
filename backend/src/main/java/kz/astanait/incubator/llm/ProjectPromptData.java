package kz.astanait.incubator.llm;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.project.ProjectSnapshot;

/**
 * Данные проекта для промпта: JSON, который вставляется между тегами project.
 * Имена участников команды не передаются (для оценки достаточно ролей): меньше персональных данных уходит в модель.
 */
public final class ProjectPromptData {

    private ProjectPromptData() {
    }

    public static String json(ObjectMapper mapper, ProjectSnapshot s) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("title", s.title());
        data.put("direction", s.direction().name());
        data.put("stage", s.stage().name());
        data.put("version", s.version());
        data.put("problem", s.problem());
        data.put("solution", s.solution());
        data.put("market", s.market());
        data.put("businessModel", s.businessModel());
        data.put("competitors", s.competitors());
        List<String> roles = s.team().stream()
                .map(m -> m.roleInTeam() == null || m.roleInTeam().isBlank() ? "роль не указана" : m.roleInTeam())
                .toList();
        data.put("teamSize", roles.size());
        data.put("teamRoles", roles);
        try {
            return ModelOutput.neutralizeProjectTags(mapper.writerWithDefaultPrettyPrinter().writeValueAsString(data));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Не удалось подготовить данные проекта для модели", e);
        }
    }
}
