CREATE TABLE workflows (
    id         VARCHAR(36)  NOT NULL PRIMARY KEY,
    project_id VARCHAR(36)  NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    name       VARCHAR(120) NOT NULL,
    created_at BIGINT       NOT NULL,
    updated_at BIGINT       NOT NULL
);

CREATE INDEX idx_workflows_project ON workflows (project_id, created_at);

-- config is JSON, and its "type" repeats the type column. node_id is chosen by the editor and unique in a workflow.
CREATE TABLE workflow_nodes (
    workflow_id VARCHAR(36)  NOT NULL REFERENCES workflows (id) ON DELETE CASCADE,
    position    INTEGER      NOT NULL,
    node_id     VARCHAR(36)  NOT NULL,
    type        VARCHAR(30)  NOT NULL,
    name        VARCHAR(120) NOT NULL,
    x           INTEGER      NOT NULL,
    y           INTEGER      NOT NULL,
    config      TEXT         NOT NULL,
    PRIMARY KEY (workflow_id, position)
);

-- branch is TRUE or FALSE after a condition, and null after any other step.
CREATE TABLE workflow_edges (
    workflow_id VARCHAR(36) NOT NULL REFERENCES workflows (id) ON DELETE CASCADE,
    position    INTEGER     NOT NULL,
    source_id   VARCHAR(36) NOT NULL,
    target_id   VARCHAR(36) NOT NULL,
    branch      VARCHAR(5),
    PRIMARY KEY (workflow_id, position)
);
