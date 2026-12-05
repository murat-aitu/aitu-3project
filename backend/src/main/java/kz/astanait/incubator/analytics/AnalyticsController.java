package kz.astanait.incubator.analytics;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import kz.astanait.incubator.analytics.dto.AnalyticsSummary;
import kz.astanait.incubator.auth.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/analytics")
@Tag(name = "Аналитика")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final CurrentUser currentUser;

    public AnalyticsController(AnalyticsService analyticsService, CurrentUser currentUser) {
        this.analyticsService = analyticsService;
        this.currentUser = currentUser;
    }

    @GetMapping("/summary")
    @Operation(operationId = "analyticsSummary",
            summary = "Сводка для руководства: проекты, охват студентов, стадии, школы, средний балл")
    public AnalyticsSummary summary() {
        return analyticsService.summary(currentUser.get());
    }
}
