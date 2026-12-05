package kz.astanait.incubator.project.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import kz.astanait.incubator.project.Direction;
import kz.astanait.incubator.project.Stage;

/**
 * Создание проекта. Владелец берётся из токена: ownerId в теле (как в старом моке) игнорируется.
 * Правила совпадают с формой web: название до 80 символов; проблема, решение и рынок от 20 символов.
 */
public record ProjectCreateRequest(
        @NotBlank(message = "Укажите название проекта")
        @Size(max = 80, message = "Название не длиннее 80 символов")
        String title,
        @NotNull(message = "Выберите направление")
        Direction direction,
        /* По умолчанию IDEA. */
        Stage stage,
        @NotBlank(message = "Опишите проблему")
        @Size(min = 20, max = 5000, message = "Проблема: от 20 до 5000 символов")
        String problem,
        @NotBlank(message = "Опишите решение")
        @Size(min = 20, max = 5000, message = "Решение: от 20 до 5000 символов")
        String solution,
        @NotBlank(message = "Опишите рынок и аудиторию")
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
        /* По умолчанию школа автора из профиля. */
        @Size(max = 200, message = "Название школы не длиннее 200 символов")
        String school) {
}
