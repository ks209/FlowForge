CREATE TABLE api_collections (
    id         VARCHAR(36)  NOT NULL PRIMARY KEY,
    project_id VARCHAR(36)  NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    name       VARCHAR(120) NOT NULL,
    created_at BIGINT       NOT NULL,
    updated_at BIGINT       NOT NULL
);

CREATE INDEX idx_api_collections_project ON api_collections (project_id, created_at);

-- config is JSON: query parameters, headers, authentication and body. Credentials inside it are encrypted.
CREATE TABLE api_requests (
    id            VARCHAR(36)   NOT NULL PRIMARY KEY,
    collection_id VARCHAR(36)   NOT NULL REFERENCES api_collections (id) ON DELETE CASCADE,
    name          VARCHAR(120)  NOT NULL,
    method        VARCHAR(10)   NOT NULL,
    url           VARCHAR(8000) NOT NULL,
    config        TEXT          NOT NULL,
    created_at    BIGINT        NOT NULL,
    updated_at    BIGINT        NOT NULL
);

CREATE INDEX idx_api_requests_collection ON api_requests (collection_id, created_at);

CREATE TABLE environments (
    id         VARCHAR(36)  NOT NULL PRIMARY KEY,
    project_id VARCHAR(36)  NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    name       VARCHAR(120) NOT NULL,
    created_at BIGINT       NOT NULL,
    updated_at BIGINT       NOT NULL
);

CREATE INDEX idx_environments_project ON environments (project_id, created_at);

-- The value is encrypted when secret is true.
CREATE TABLE environment_variables (
    environment_id VARCHAR(36)  NOT NULL REFERENCES environments (id) ON DELETE CASCADE,
    position       INTEGER      NOT NULL,
    name           VARCHAR(120) NOT NULL,
    value          TEXT         NOT NULL,
    secret         BOOLEAN      NOT NULL,
    PRIMARY KEY (environment_id, position)
);
