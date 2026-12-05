package kz.astanait.incubator.common;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Структура resources/demo/demo-data.json: те же поля, что в web/src/mocks/data.ts,
 * плюс таблица ids (демо-id -> фиксированный UUID).
 */
public record DemoData(
        Map<String, String> ids,
        List<DemoUser> users,
        List<DemoProject> projects,
        List<DemoEvaluation> evaluations,
        List<DemoComment> comments,
        List<DemoReview> expertReviews) {

    public UUID uuid(String demoId) {
        if (demoId == null) {
            return null;
        }
        String value = ids.get(demoId);
        if (value == null) {
            throw new IllegalStateException("В demo-data.json нет UUID для id '" + demoId + "'");
        }
        return UUID.fromString(value);
    }

    public record DemoUser(String id, String fullName, String email, String role, String school, Integer course) {
    }

    public record DemoTeamMember(String userId, String fullName, String roleInTeam) {
    }

    public record DemoProject(String id, String ownerId, String title, String direction, String stage,
                              String problem, String solution, String market, String businessModel,
                              String competitors, List<DemoTeamMember> team, int version, Instant createdAt,
                              Instant updatedAt, boolean openForInvestors, Integer latestScore, String school) {
    }

    public record DemoCriterion(String key, int score, String rationale) {
    }

    public record DemoEvaluation(String id, String projectId, int projectVersion, String status, Instant createdAt,
                                 Integer totalScore, List<DemoCriterion> criteria, List<String> recommendations,
                                 String modelVersion, String promptVersion) {
    }

    public record DemoComment(String id, String projectId, String authorId, String text, Instant createdAt) {
    }

    public record DemoReview(String id, String projectId, String mentorId, String conclusion, int finalScore,
                             Instant createdAt) {
    }
}
