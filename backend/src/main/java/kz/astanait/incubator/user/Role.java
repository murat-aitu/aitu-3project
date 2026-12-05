package kz.astanait.incubator.user;

/** Роли платформы. Значения совпадают с Role в web/src/domain/types.ts. */
public enum Role {
    STUDENT,
    MENTOR,
    EXPERT,
    COMMERCIALIZATION,
    MANAGEMENT,
    ADMIN;

    /** Может читать любой проект (не только свой). */
    public boolean canReadAnyProject() {
        return this != STUDENT;
    }

    /** Ментор или эксперт: очередь, комментарии, экспертное заключение. */
    public boolean isReviewer() {
        return this == MENTOR || this == EXPERT;
    }
}
