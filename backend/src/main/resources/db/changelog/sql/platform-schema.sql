SET search_path to athens_db;

CREATE SCHEMA IF NOT EXISTS athens;

CREATE TABLE IF NOT EXISTS athens.accounts (
    id UUID PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(60) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS athens.account_roles (
    account_id UUID PRIMARY KEY REFERENCES athens.accounts (id) ON DELETE CASCADE,
    role VARCHAR(16) NOT NULL CHECK (role IN ('USER', 'ADMIN'))
);

CREATE TABLE IF NOT EXISTS athens.spring_session (
    primary_id CHAR(36) NOT NULL,
    session_id CHAR(36) NOT NULL,
    creation_time BIGINT NOT NULL,
    last_access_time BIGINT NOT NULL,
    max_inactive_interval INT NOT NULL,
    expiry_time BIGINT NOT NULL,
    principal_name VARCHAR(100),
    CONSTRAINT spring_session_pk PRIMARY KEY (primary_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS spring_session_ix1
    ON athens.spring_session (session_id);
CREATE INDEX IF NOT EXISTS spring_session_ix2
    ON athens.spring_session (expiry_time);
CREATE INDEX IF NOT EXISTS spring_session_ix3
    ON athens.spring_session (principal_name);

CREATE TABLE IF NOT EXISTS athens.spring_session_attributes (
    session_primary_id CHAR(36) NOT NULL,
    attribute_name VARCHAR(200) NOT NULL,
    attribute_bytes BYTEA NOT NULL,
    CONSTRAINT spring_session_attributes_pk PRIMARY KEY (session_primary_id, attribute_name),
    CONSTRAINT spring_session_attributes_fk
        FOREIGN KEY (session_primary_id)
        REFERENCES athens.spring_session (primary_id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS spring_session_attributes_ix1
    ON athens.spring_session_attributes (session_primary_id);

CREATE TABLE IF NOT EXISTS athens.lobbies (
    id UUID PRIMARY KEY,
    mode VARCHAR(16) NOT NULL CHECK (mode IN ('CITY', 'MUSEUM')),
    title VARCHAR(160) NOT NULL,
    status VARCHAR(16) NOT NULL CHECK (status IN ('WAITING', 'PLAYING')),
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (id, mode)
);

CREATE TABLE IF NOT EXISTS athens.lobby_memberships (
    id UUID PRIMARY KEY,
    lobby_id UUID NOT NULL,
    account_id UUID NOT NULL REFERENCES athens.accounts (id) ON DELETE CASCADE,
    mode VARCHAR(16) NOT NULL CHECK (mode IN ('CITY', 'MUSEUM')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    is_game_master BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT lobby_memberships_lobby_mode_fk
        FOREIGN KEY (lobby_id, mode) REFERENCES athens.lobbies (id, mode) ON DELETE CASCADE,
    CONSTRAINT lobby_memberships_unique_account_lobby UNIQUE (account_id, lobby_id),
    CONSTRAINT lobby_memberships_active_game_master CHECK (NOT is_game_master OR active)
);

CREATE UNIQUE INDEX IF NOT EXISTS lobby_memberships_one_current_museum
    ON athens.lobby_memberships (account_id)
    WHERE mode = 'MUSEUM' AND active;
CREATE UNIQUE INDEX IF NOT EXISTS lobby_memberships_one_game_master
    ON athens.lobby_memberships (lobby_id)
    WHERE is_game_master;
CREATE INDEX IF NOT EXISTS lobby_memberships_account_mode_active
    ON athens.lobby_memberships (account_id, mode)
    WHERE active;

INSERT INTO athens.accounts (id, email, password_hash)
VALUES
    ('00000000-0000-0000-0000-000000000101', 'user@athens.test', '$2a$10$7y0iEj2YFH5cKnx20u81Y.CU2UEH/5E9IokoGDccRWX.PrzxKuKE6'),
    ('00000000-0000-0000-0000-000000000102', 'admin@athens.test', '$2a$10$xr7A9c8OPxr7QKQs5rvXS.ZahvZgzMBGInIXVZww2q56TYh7rwd02')
ON CONFLICT (email) DO NOTHING;

INSERT INTO athens.account_roles (account_id, role)
SELECT id, 'USER' FROM athens.accounts WHERE email = 'user@athens.test'
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO athens.account_roles (account_id, role)
SELECT id, 'ADMIN' FROM athens.accounts WHERE email = 'admin@athens.test'
ON CONFLICT (account_id) DO NOTHING;
