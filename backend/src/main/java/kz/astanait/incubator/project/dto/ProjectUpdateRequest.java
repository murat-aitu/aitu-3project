package kz.astanait.incubator.project.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import kz.astanait.incubator.project.Direction;
import kz.astanait.incubator.project.Stage;

/**
 * Частичное обновление (как updateProject(id, patch: Partial) в моке): поле null не меняется.
 * Каждый успешный PUT увеличивает version на 1.
 */
public record ProjectUpdateRequest(
        @Size(max = 80, message = "Название не длиннее 80 символов")
        @Pattern(regexp = "(?s).*\\S.*", message = "Название не может быть пустым")
        String title,
        Direction direction,
        Stage stage,
        @Size(min = 20, max = 5000, message = "Проблема: от 20 до 5000 символов")
        String problem,
        @Size(min = 20, max = 5000, message = "Решение: от 20 до 5000 символов")
        String solution,
        @Size(min = 20, max = 5000, message = "Рынок: от 20 до 5000 символов")
        String market,
        @Size(max = 5000, message = "Бизнес-модель не длиннее 5000 символов")
        String businessModel,
        @Size(max = 5000, message = "Конкуренты: не длиннее 5000 символов")
        String competitors,
        @Valid
        @Size(max = 20, message = "В команде не больше 20 участников")
        List<TeamMemberDto> team,
        Boolean openForInvestors,
        @Size(max = 200, message = "Название школы не длиннее 200 символов")
        String school) {
}
