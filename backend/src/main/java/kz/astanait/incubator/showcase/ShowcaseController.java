package kz.astanait.incubator.showcase;

import java.util.List;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import kz.astanait.incubator.project.Direction;
import kz.astanait.incubator.project.Stage;
import kz.astanait.incubator.project.dto.ProjectResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/showcase")
@Tag(name = "Витрина")
public class ShowcaseController {

    private final ShowcaseService showcaseService;

    public ShowcaseController(ShowcaseService showcaseService) {
        this.showcaseService = showcaseService;
    }

    @GetMapping
    @Operation(operationId = "showcase", summary = "Витрина проектов для всех вошедших пользователей")
    public List<ProjectResponse> search(
            @RequestParam(required = false) Direction direction,
            @RequestParam(required = false) Stage stage,
            @Parameter(description = "Минимальный effectiveScore (0-100)")
            @RequestParam(required = false)
            @Min(value = 0, message = "minScore от 0 до 100")
            @Max(value = 100, message = "minScore от 0 до 100")
            Integer minScore) {
        return showcaseService.search(direction, stage, minScore);
    }
}
