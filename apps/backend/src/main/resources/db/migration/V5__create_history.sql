-- Requests sent from the API client, with their response. Only the newest are kept.
-- definition is JSON with its credentials encrypted, as in api_requests. response is JSON with the body cut short.
CREATE TABLE request_history (
    id             VARCHAR(36)   NOT NULL PRIMARY KEY,
    project_id     VARCHAR(36)   REFERENCES projects (id) ON DELETE CASCADE,
    request_id     VARCHAR(36),
    environment_id VARCHAR(36),
    name           VARCHAR(120)  NOT NULL,
    method         VARCHAR(10)   NOT NULL,
    url            VARCHAR(8000) NOT NULL,
    definition     TEXT          NOT NULL,
    status         INTEGER,
    error_code     VARCHAR(40),
    error_message  TEXT,
    response       TEXT,
    duration_ms    BIGINT,
    size_bytes     BIGINT,
    created_at     BIGINT        NOT NULL,
    updated_at     BIGINT        NOT NULL
);

CREATE INDEX idx_request_history_created ON request_history (created_at);

-- A run of a workflow. steps is JSON: what each step did, in the order they ran.
CREATE TABLE workflow_runs (
    id             VARCHAR(36)  NOT NULL PRIMARY KEY,
    workflow_id    VARCHAR(36)  NOT NULL REFERENCES workflows (id) ON DELETE CASCADE,
    project_id     VARCHAR(36)  NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    workflow_name  VARCHAR(120) NOT NULL,
    environment_id VARCHAR(36),
    status         VARCHAR(12)  NOT NULL,
    message        TEXT,
    steps          TEXT         NOT NULL,
    steps_total    INTEGER      NOT NULL,
    steps_passed   INTEGER      NOT NULL,
    steps_failed   INTEGER      NOT NULL,
    finished_at    BIGINT,
    created_at     BIGINT       NOT NULL,
    updated_at     BIGINT       NOT NULL
);

CREATE INDEX idx_workflow_runs_project ON workflow_runs (project_id, created_at);
