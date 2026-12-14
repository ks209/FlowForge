-- One row: what apps need to connect to the network inspector. Both values are encrypted. Captured calls are never stored.
CREATE TABLE capture_pairing (
    id         VARCHAR(36) NOT NULL PRIMARY KEY,
    token      TEXT        NOT NULL,
    keystore   TEXT        NOT NULL,
    created_at BIGINT      NOT NULL,
    updated_at BIGINT      NOT NULL
);
