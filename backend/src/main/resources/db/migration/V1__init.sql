-- Полная схема MVP. Работает на PostgreSQL и на H2 в режиме PostgreSQL:
-- UUID, VARCHAR, TEXT, INTEGER, BOOLEAN, TIMESTAMP WITH TIME ZONE (все даты в UTC).
-- Слова KEY, VALUE, USER зарезервированы в H2, поэтому колонки названы criterion_key, body и т.п.

CREATE TABLE users (
    id          UUID PRIMARY KEY,
    -- Внешний идентификатор (MyDU при подключении SSO; в демо: u-student-1 и т.п.).
    external_id VARCHAR(100) UNIQUE,
    full_name   VARCHAR(200) NOT NULL,
    email       VARCHAR(200) NOT NULL UNIQUE,
    role        VARCHAR(30)  NOT NULL,
    school      VARCHAR(200),
    course      INTEGER,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE projects (
    id                 UUID PRIMARY KEY,
    owner_id           UUID         NOT NULL REFERENCES users (id),
    title              VARCHAR(200) NOT NULL,
    direction          VARCHAR(30)  NOT NULL,
    stage              VARCHAR(30)  NOT NULL,
    problem            TEXT         NOT NULL,
    solution           TEXT         NOT NULL,
    market             TEXT         NOT NULL,
    business_model     TEXT         NOT NULL,
    competitors        TEXT         NOT NULL,
    -- Номер версии проекта для истории (не оптимистическая блокировка).
    version            INTEGER      NOT NULL,
    open_for_investors BOOLEAN      NOT NULL,
    latest_score       INTEGER,
    school             VARCHAR(200),
    created_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at         TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_projects_owner ON projects (owner_id);

CREATE TABLE project_team_members (
    project_id   UUID         NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    sort_order   INTEGER      NOT NULL,
    user_id      UUID,
    full_name    VARCHAR(200) NOT NULL,
    role_in_team VARCHAR(200) NOT NULL,
    PRIMARY KEY (project_id, sort_order)
);

-- Снимок проекта на каждую версию (создание и каждый PUT). payload: JSON в TEXT.
CREATE TABLE project_versions (
    id         UUID PRIMARY KEY,
    project_id UUID    NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    version    INTEGER NOT NULL,
    payload    TEXT    NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_project_versions UNIQUE (project_id, version)
);

CREATE TABLE evaluations (
    id              UUID PRIMARY KEY,
    project_id      UUID        NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    project_version INTEGER     NOT NULL,
    status          VARCHAR(20) NOT NULL,
    total_score     INTEGER,
    model_version   VARCHAR(100),
    prompt_version  VARCHAR(100),
    error_message   VARCHAR(1000),
    -- Аудит: что отправили модели и что она вернула. Наружу не отдаётся.
    raw_request     TEXT,
    raw_response    TEXT,
    -- Оценка из демо-данных: источник для запасного режима evaluation.fallback-on-error.
    seed            BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    completed_at    TIMESTAMP WITH TIME ZONE
);
CREATE INDEX idx_evaluations_project ON evaluations (project_id, created_at);
CREATE INDEX idx_evaluations_status ON evaluations (status);

CREATE TABLE evaluation_criteria (
    evaluation_id UUID          NOT NULL REFERENCES evaluations (id) ON DELETE CASCADE,
    sort_order    INTEGER       NOT NULL,
    criterion_key VARCHAR(30)   NOT NULL,
    score         INTEGER       NOT NULL,
    rationale     VARCHAR(2000) NOT NULL,
    PRIMARY KEY (evaluation_id, sort_order)
);

CREATE TABLE evaluation_recommendations (
    evaluation_id  UUID          NOT NULL REFERENCES evaluations (id) ON DELETE CASCADE,
    sort_order     INTEGER       NOT NULL,
    recommendation VARCHAR(2000) NOT NULL,
    PRIMARY KEY (evaluation_id, sort_order)
);

CREATE TABLE comments (
    id         UUID PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    author_id  UUID NOT NULL REFERENCES users (id),
    body       TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_comments_project ON comments (project_id, created_at);

-- Одно экспертное заключение на проект; повторная отправка его обновляет.
CREATE TABLE expert_reviews (
    id          UUID PRIMARY KEY,
    project_id  UUID    NOT NULL UNIQUE REFERENCES projects (id) ON DELETE CASCADE,
    mentor_id   UUID    NOT NULL REFERENCES users (id),
    conclusion  TEXT    NOT NULL,
    final_score INTEGER NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Одна актуальная запись питча на проект. slides_json: JSON слайдов в TEXT.
CREATE TABLE pitches (
    id              UUID PRIMARY KEY,
    project_id      UUID        NOT NULL UNIQUE REFERENCES projects (id) ON DELETE CASCADE,
    project_version INTEGER     NOT NULL,
    status          VARCHAR(20) NOT NULL,
    slides_json     TEXT,
    model_version   VARCHAR(100),
    prompt_version  VARCHAR(100),
    error_message   VARCHAR(1000),
    raw_request     TEXT,
    raw_response    TEXT,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_pitches_status ON pitches (status);
