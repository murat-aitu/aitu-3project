package kz.astanait.incubator.project;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import kz.astanait.incubator.common.BaseEntity;
import org.hibernate.annotations.DynamicUpdate;

/**
 * Проект студента. @DynamicUpdate: UPDATE пишет только изменённые колонки, поэтому сохранение формы
 * не затирает latestScore, который параллельно записывает обработчик ИИ-оценки.
 */
@Entity
@Table(name = "projects")
@DynamicUpdate
public class Project extends BaseEntity {

    @Column(name = "owner_id", nullable = false, updatable = false)
    private UUID ownerId;

    @Column(name = "title", nullable = false)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "direction", nullable = false)
    private Direction direction;

    @Enumerated(EnumType.STRING)
    @Column(name = "stage", nullable = false)
    private Stage stage;

    @Column(name = "problem", nullable = false)
    private String problem;

    @Column(name = "solution", nullable = false)
    private String solution;

    @Column(name = "market", nullable = false)
    private String market;

    @Column(name = "business_model", nullable = false)
    private String businessModel;

    @Column(name = "competitors", nullable = false)
    private String competitors;

    @ElementCollection
    @CollectionTable(name = "project_team_members", joinColumns = @JoinColumn(name = "project_id"))
    @OrderColumn(name = "sort_order")
    private List<TeamMember> team = new ArrayList<>();

    /** Номер версии для истории изменений: 1 при создании, +1 на каждое сохранение. Не @Version. */
    @Column(name = "version", nullable = false)
    private int version;

    @Column(name = "open_for_investors", nullable = false)
    private boolean openForInvestors;

    @Column(name = "latest_score")
    private Integer latestScore;

    @Column(name = "school")
    private String school;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Project() {
        // для JPA
    }

    /** Полный конструктор: для создания (version = 1) и для демо-данных. */
    public Project(UUID id, UUID ownerId, String title, Direction direction, Stage stage, String problem,
                   String solution, String market, String businessModel, String competitors, List<TeamMember> team,
                   int version, boolean openForInvestors, Integer latestScore, String school, Instant createdAt,
                   Instant updatedAt) {
        super(id);
        this.ownerId = ownerId;
        this.title = title;
        this.direction = direction;
        this.stage = stage;
        this.problem = nullToEmpty(problem);
        this.solution = nullToEmpty(solution);
        this.market = nullToEmpty(market);
        this.businessModel = nullToEmpty(businessModel);
        this.competitors = nullToEmpty(competitors);
        this.team = new ArrayList<>(team == null ? List.of() : team);
        this.version = version;
        this.openForInvestors = openForInvestors;
        this.latestScore = latestScore;
        this.school = school;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /** Фиксирует сохранение изменений: номер версии растёт на 1. */
    public void markEdited(Instant now) {
        this.version++;
        this.updatedAt = now;
    }

    public boolean isOwnedBy(UUID userId) {
        return ownerId.equals(userId);
    }

    public void changeTitle(String title) {
        this.title = title;
    }

    public void changeDirection(Direction direction) {
        this.direction = direction;
    }

    public void changeStage(Stage stage) {
        this.stage = stage;
    }

    public void changeProblem(String problem) {
        this.problem = nullToEmpty(problem);
    }

    public void changeSolution(String solution) {
        this.solution = nullToEmpty(solution);
    }

    public void changeMarket(String market) {
        this.market = nullToEmpty(market);
    }

    public void changeBusinessModel(String businessModel) {
        this.businessModel = nullToEmpty(businessModel);
    }

    public void changeCompetitors(String competitors) {
        this.competitors = nullToEmpty(competitors);
    }

    public void replaceTeam(List<TeamMember> members) {
        this.team.clear();
        this.team.addAll(members);
    }

    public void changeOpenForInvestors(boolean openForInvestors) {
        this.openForInvestors = openForInvestors;
    }

    public void changeSchool(String school) {
        this.school = school;
    }

    public void recordScore(Integer score) {
        this.latestScore = score;
    }

    private static String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    public UUID getOwnerId() {
        return ownerId;
    }

    public String getTitle() {
        return title;
    }

    public Direction getDirection() {
        return direction;
    }

    public Stage getStage() {
        return stage;
    }

    public String getProblem() {
        return problem;
    }

    public String getSolution() {
        return solution;
    }

    public String getMarket() {
        return market;
    }

    public String getBusinessModel() {
        return businessModel;
    }

    public String getCompetitors() {
        return competitors;
    }

    public List<TeamMember> getTeam() {
        return team;
    }

    public int getVersion() {
        return version;
    }

    public boolean isOpenForInvestors() {
        return openForInvestors;
    }

    public Integer getLatestScore() {
        return latestScore;
    }

    public String getSchool() {
        return school;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
