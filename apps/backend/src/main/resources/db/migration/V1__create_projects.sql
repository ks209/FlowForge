-- Timestamps are UTC epoch milliseconds. BIGINT has INTEGER affinity in SQLite
-- and keeps the column type portable to other databases.
CREATE TABLE projects (
    id          VARCHAR(36)   NOT NULL PRIMARY KEY,
    name        VARCHAR(120)  NOT NULL,
    description VARCHAR(2000) NOT NULL DEFAULT '',
    created_at  BIGINT        NOT NULL,
    updated_at  BIGINT        NOT NULL
);

CREATE INDEX idx_projects_updated_at ON projects (updated_at DESC);
