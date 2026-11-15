CREATE SCHEMA IF NOT EXISTS athens;

CREATE SEQUENCE IF NOT EXISTS athens.accounts_id_seq INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS athens.accounts (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.accounts_id_seq'),
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(60) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE SEQUENCE IF NOT EXISTS athens.roles_id_seq INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS athens.roles (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.roles_id_seq'),
    name VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS athens.account_role (
    account_id BIGINT PRIMARY KEY REFERENCES athens.accounts (id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES athens.roles (id) ON DELETE CASCADE
);

CREATE SEQUENCE IF NOT EXISTS athens.game_modes_id_seq INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS athens.game_modes (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.game_modes_id_seq'),
    name VARCHAR(20) NOT NULL UNIQUE
);

CREATE SEQUENCE IF NOT EXISTS athens.lobby_statuses_id_seq INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS athens.lobby_statuses (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.lobby_statuses_id_seq'),
    name VARCHAR(20) NOT NULL UNIQUE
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

CREATE SEQUENCE IF NOT EXISTS athens.lobbies_id_seq INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS athens.lobbies (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.lobbies_id_seq'),
    mode_id BIGINT NOT NULL REFERENCES athens.game_modes (id),
    title VARCHAR(160) NOT NULL,
    status_id BIGINT NOT NULL REFERENCES athens.lobby_statuses (id),
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT lobbies_id_mode_id_key UNIQUE (id, mode_id)
);

CREATE SEQUENCE IF NOT EXISTS athens.lobby_memberships_id_seq INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS athens.lobby_memberships (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.lobby_memberships_id_seq'),
    lobby_id BIGINT NOT NULL,
    account_id BIGINT NOT NULL REFERENCES athens.accounts (id) ON DELETE CASCADE,
    mode_id BIGINT NOT NULL REFERENCES athens.game_modes (id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    is_game_master BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT lobby_memberships_lobby_mode_fk
        FOREIGN KEY (lobby_id, mode_id) REFERENCES athens.lobbies (id, mode_id) ON DELETE CASCADE,
    CONSTRAINT lobby_memberships_unique_account_lobby UNIQUE (account_id, lobby_id),
    CONSTRAINT lobby_memberships_active_game_master CHECK (NOT is_game_master OR active)
);

-- mode_id = 2 is MUSEUM: fresh-schema IDs depend on CITY being seeded before MUSEUM.
CREATE UNIQUE INDEX IF NOT EXISTS lobby_memberships_one_current_museum
    ON athens.lobby_memberships (account_id)
    WHERE mode_id = 2 AND active;
CREATE UNIQUE INDEX IF NOT EXISTS lobby_memberships_one_game_master
    ON athens.lobby_memberships (lobby_id)
    WHERE is_game_master;
CREATE INDEX IF NOT EXISTS lobby_memberships_account_mode_active
    ON athens.lobby_memberships (account_id, mode_id)
    WHERE active;

INSERT INTO athens.accounts (email, password_hash)
VALUES
    ('user@athens.test', '$2y$10$fvTqmflj6adTRP/.hGhxJ.72JNM6WRqXnS92nTqlxuYYNzvF6Msta'),
    ('admin@athens.test', '$2y$10$fvTqmflj6adTRP/.hGhxJ.72JNM6WRqXnS92nTqlxuYYNzvF6Msta')
ON CONFLICT (email) DO NOTHING;

INSERT INTO athens.roles (name)
VALUES
    ('USER'),
    ('ADMIN')
ON CONFLICT (name) DO NOTHING;

INSERT INTO athens.game_modes (name)
VALUES
    ('CITY'),
    ('MUSEUM')
ON CONFLICT (name) DO NOTHING;

INSERT INTO athens.lobby_statuses (name)
VALUES
    ('WAITING'),
    ('PLAYING'),
    ('FINISHED'),
    ('CANCELLED')
ON CONFLICT (name) DO NOTHING;

INSERT INTO athens.account_role (account_id, role_id)
SELECT id, (SELECT id FROM athens.roles WHERE name = 'USER') FROM athens.accounts WHERE email = 'user@athens.test'
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO athens.account_role (account_id, role_id)
SELECT id, (SELECT id FROM athens.roles WHERE name = 'ADMIN') FROM athens.accounts WHERE email = 'admin@athens.test'
ON CONFLICT (account_id) DO NOTHING;
