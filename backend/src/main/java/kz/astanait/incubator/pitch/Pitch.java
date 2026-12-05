package kz.astanait.incubator.pitch;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import kz.astanait.incubator.common.BaseEntity;

/**
 * Актуальный питч проекта (одна запись на проект). Слайды хранятся как JSON; файл PPTX собирается при
 * скачивании, модель повторно не вызывается. rawRequest и rawResponse только для аудита.
 */
@Entity
@Table(name = "pitches")
public class Pitch extends BaseEntity {

    private static final int ERROR_MESSAGE_LIMIT = 1000;

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "project_version", nullable = false)
    private int projectVersion;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private PitchStatus status;

    @Column(name = "slides_json")
    private String slidesJson;

    @Column(name = "model_version", length = 100)
    private String modelVersion;

    @Column(name = "prompt_version", length = 100)
    private String promptVersion;

    @Column(name = "error_message", length = ERROR_MESSAGE_LIMIT)
    private String errorMessage;

    @Column(name = "raw_request")
    private String rawRequest;

    @Column(name = "raw_response")
    private String rawResponse;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Pitch() {
        // для JPA
    }

    private Pitch(UUID id, UUID projectId) {
        super(id);
        this.projectId = projectId;
    }

    public static Pitch pending(UUID id, UUID projectId, int projectVersion, String promptVersion, Instant now) {
        Pitch pitch = new Pitch(id, projectId);
        pitch.restart(projectVersion, promptVersion, now);
        return pitch;
    }

    /** Новая генерация вместо прежней: createdAt — время запуска текущей генерации. */
    public void restart(int version, String prompt, Instant now) {
        this.projectVersion = version;
        this.status = PitchStatus.PENDING;
        this.slidesJson = null;
        this.modelVersion = null;
        this.promptVersion = prompt;
        this.errorMessage = null;
        this.rawRequest = null;
        this.rawResponse = null;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void complete(String slides, String model, String request, String response, Instant now) {
        this.status = PitchStatus.DONE;
        this.slidesJson = slides;
        this.modelVersion = model;
        this.rawRequest = request;
        this.rawResponse = response;
        this.errorMessage = null;
        this.updatedAt = now;
    }

    public void fail(String message, String request, String response, Instant now) {
        this.status = PitchStatus.FAILED;
        this.errorMessage = message.length() > ERROR_MESSAGE_LIMIT
                ? message.substring(0, ERROR_MESSAGE_LIMIT - 1) + "…"
                : message;
        if (request != null) {
            this.rawRequest = request;
        }
        if (response != null) {
            this.rawResponse = response;
        }
        this.updatedAt = now;
    }

    public boolean isPending() {
        return status == PitchStatus.PENDING;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public int getProjectVersion() {
        return projectVersion;
    }

    public PitchStatus getStatus() {
        return status;
    }

    public String getSlidesJson() {
        return slidesJson;
    }

    public String getModelVersion() {
        return modelVersion;
    }

    public String getPromptVersion() {
        return promptVersion;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public String getRawRequest() {
        return rawRequest;
    }

    public String getRawResponse() {
        return rawResponse;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
