package kz.astanait.incubator.project;

import java.util.List;
import java.util.UUID;

/**
 * Содержимое проекта на конкретной версии. Хранится как JSON в project_versions.payload и служит
 * входом для ИИ-экспертизы и генерации питча (модель видит ровно ту версию, на которой запущена оценка).
 */
public record ProjectSnapshot(
        UUID projectId,
        int version,
        String title,
        Direction direction,
        Stage stage,
        String problem,
        String solution,
        String market,
        String businessModel,
        String competitors,
        List<Member> team,
        boolean openForInvestors,
        String school) {

    public record Member(String fullName, String roleInTeam) {
    }

    public static ProjectSnapshot of(Project p) {
        List<Member> members = p.getTeam().stream()
                .map(m -> new Member(m.getFullName(), m.getRoleInTeam()))
                .toList();
        return new ProjectSnapshot(p.getId(), p.getVersion(), p.getTitle(), p.getDirection(), p.getStage(),
                p.getProblem(), p.getSolution(), p.getMarket(), p.getBusinessModel(), p.getCompetitors(), members,
                p.isOpenForInvestors(), p.getSchool());
    }
}
