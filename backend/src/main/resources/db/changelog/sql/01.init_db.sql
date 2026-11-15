DROP TABLE IF EXISTS
    athens.spring_session_attributes,
    athens.play_sessions,
    athens.lobby_memberships,
    athens.lobbies,
    athens.prepared_answer_options,
    athens.prepared_questions,
    athens.prepared_locations,
    athens.prepared_threads,
    athens.prepared_games,
    athens.spring_session,
    athens.account_role,
    athens.lobby_statuses,
    athens.game_modes,
    athens.roles,
    athens.accounts
CASCADE;

DROP SEQUENCE IF EXISTS
    athens.play_sessions_id_seq,
    athens.lobby_memberships_id_seq,
    athens.lobbies_id_seq,
    athens.prepared_answer_options_id_seq,
    athens.prepared_questions_id_seq,
    athens.prepared_locations_id_seq,
    athens.prepared_threads_id_seq,
    athens.prepared_games_id_seq,
    athens.lobby_statuses_id_seq,
    athens.game_modes_id_seq,
    athens.roles_id_seq,
    athens.accounts_id_seq
CASCADE;

CREATE SCHEMA IF NOT EXISTS athens;

CREATE SEQUENCE athens.accounts_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.roles_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.game_modes_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.lobby_statuses_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.lobbies_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.lobby_memberships_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.prepared_games_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.prepared_threads_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.prepared_locations_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.prepared_questions_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.prepared_answer_options_id_seq INCREMENT BY 1;
CREATE SEQUENCE athens.play_sessions_id_seq INCREMENT BY 1;

CREATE TABLE athens.accounts (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.accounts_id_seq'),
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(60) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50)
);

CREATE TABLE athens.roles (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.roles_id_seq'),
    name VARCHAR(20) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50)
);

CREATE TABLE athens.account_role (
    account_id BIGINT PRIMARY KEY REFERENCES athens.accounts (id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES athens.roles (id) ON DELETE CASCADE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50)
);

CREATE TABLE athens.game_modes (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.game_modes_id_seq'),
    name VARCHAR(20) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50)
);

CREATE TABLE athens.lobby_statuses (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.lobby_statuses_id_seq'),
    name VARCHAR(20) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50)
);

CREATE TABLE athens.spring_session (
    primary_id CHAR(36) NOT NULL,
    session_id CHAR(36) NOT NULL,
    creation_time BIGINT NOT NULL,
    last_access_time BIGINT NOT NULL,
    max_inactive_interval INT NOT NULL,
    expiry_time BIGINT NOT NULL,
    principal_name VARCHAR(100),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50),
    CONSTRAINT spring_session_pk PRIMARY KEY (primary_id)
);

CREATE TABLE athens.spring_session_attributes (
    session_primary_id CHAR(36) NOT NULL,
    attribute_name VARCHAR(200) NOT NULL,
    attribute_bytes BYTEA NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50),
    CONSTRAINT spring_session_attributes_pk PRIMARY KEY (session_primary_id, attribute_name),
    CONSTRAINT spring_session_attributes_fk
        FOREIGN KEY (session_primary_id)
        REFERENCES athens.spring_session (primary_id)
        ON DELETE CASCADE
);

CREATE TABLE athens.prepared_games (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.prepared_games_id_seq'),
    version INTEGER NOT NULL CHECK (version > 0),
    mode_id BIGINT NOT NULL REFERENCES athens.game_modes (id),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    available BOOLEAN NOT NULL DEFAULT FALSE,
    demo BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50)
);

CREATE TABLE athens.prepared_threads (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.prepared_threads_id_seq'),
    game_id BIGINT NOT NULL REFERENCES athens.prepared_games (id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position > 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50),
    CONSTRAINT prepared_threads_game_position_key UNIQUE (game_id, position),
    CONSTRAINT prepared_threads_game_id_key UNIQUE (game_id, id)
);

CREATE TABLE athens.prepared_locations (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.prepared_locations_id_seq'),
    game_id BIGINT NOT NULL,
    thread_id BIGINT NOT NULL,
    position INTEGER NOT NULL CHECK (position > 0),
    latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    arrival_radius_meters INTEGER NOT NULL CHECK (arrival_radius_meters > 0),
    clue TEXT NOT NULL,
    site_validated BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50),
    CONSTRAINT prepared_locations_thread_position_key UNIQUE (thread_id, position),
    CONSTRAINT prepared_locations_game_id_key UNIQUE (game_id, id),
    CONSTRAINT prepared_locations_game_thread_fk
        FOREIGN KEY (game_id, thread_id)
        REFERENCES athens.prepared_threads (game_id, id)
        ON DELETE CASCADE
);

CREATE TABLE athens.prepared_questions (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.prepared_questions_id_seq'),
    game_id BIGINT NOT NULL REFERENCES athens.prepared_games (id) ON DELETE CASCADE,
    location_id BIGINT,
    position INTEGER NOT NULL CHECK (position > 0),
    prompt TEXT NOT NULL,
    answer TEXT NOT NULL,
    explanation TEXT NOT NULL,
    provenance TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50),
    CONSTRAINT prepared_questions_game_position_key UNIQUE (game_id, position),
    CONSTRAINT prepared_questions_game_location_fk
        FOREIGN KEY (game_id, location_id)
        REFERENCES athens.prepared_locations (game_id, id)
        ON DELETE CASCADE
);

CREATE TABLE athens.prepared_answer_options (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.prepared_answer_options_id_seq'),
    question_id BIGINT NOT NULL REFERENCES athens.prepared_questions (id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position > 0),
    text TEXT NOT NULL,
    correct BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50),
    CONSTRAINT prepared_answer_options_question_position_key UNIQUE (question_id, position)
);

CREATE TABLE athens.lobbies (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.lobbies_id_seq'),
    mode_id BIGINT NOT NULL REFERENCES athens.game_modes (id),
    title VARCHAR(160) NOT NULL,
    status_id BIGINT NOT NULL REFERENCES athens.lobby_statuses (id),
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    selected_game_id BIGINT REFERENCES athens.prepared_games (id),
    selected_game_version INTEGER,
    follow_ups_enabled BOOLEAN,
    invitation_token VARCHAR(8) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50),
    CONSTRAINT lobbies_id_mode_id_key UNIQUE (id, mode_id),
    CONSTRAINT lobbies_game_selection_pair
        CHECK ((selected_game_id IS NULL) = (selected_game_version IS NULL))
);

CREATE TABLE athens.lobby_memberships (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.lobby_memberships_id_seq'),
    lobby_id BIGINT NOT NULL,
    account_id BIGINT NOT NULL REFERENCES athens.accounts (id) ON DELETE CASCADE,
    mode_id BIGINT NOT NULL REFERENCES athens.game_modes (id),
    is_game_master BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ready BOOLEAN NOT NULL DEFAULT FALSE,
    team_number INTEGER NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50),
    CONSTRAINT lobby_memberships_lobby_mode_fk
        FOREIGN KEY (lobby_id, mode_id)
        REFERENCES athens.lobbies (id, mode_id)
        ON DELETE CASCADE,
    CONSTRAINT lobby_memberships_unique_account_lobby UNIQUE (account_id, lobby_id),
    CONSTRAINT lobby_memberships_active_game_master CHECK (NOT is_game_master OR active)
);

CREATE TABLE athens.play_sessions (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.play_sessions_id_seq'),
    lobby_id BIGINT NOT NULL UNIQUE REFERENCES athens.lobbies (id) ON DELETE CASCADE,
    snapshot JSONB NOT NULL,
    started_at TIMESTAMPTZ NOT NULL,
    deadline TIMESTAMPTZ NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'system',
    last_modified_date TIMESTAMP,
    last_modified_by VARCHAR(50),
    CONSTRAINT play_sessions_deadline_after_start CHECK (deadline > started_at)
);

CREATE UNIQUE INDEX spring_session_ix1 ON athens.spring_session (session_id);
CREATE INDEX spring_session_ix2 ON athens.spring_session (expiry_time);
CREATE INDEX spring_session_ix3 ON athens.spring_session (principal_name);
CREATE INDEX spring_session_attributes_ix1 ON athens.spring_session_attributes (session_primary_id);

CREATE UNIQUE INDEX lobby_memberships_one_current_museum
    ON athens.lobby_memberships (account_id)
    WHERE mode_id = 2 AND active;
CREATE UNIQUE INDEX lobby_memberships_one_game_master
    ON athens.lobby_memberships (lobby_id)
    WHERE is_game_master;
CREATE INDEX lobby_memberships_account_mode_active
    ON athens.lobby_memberships (account_id, mode_id)
    WHERE active;
CREATE UNIQUE INDEX lobbies_invitation_token_key
    ON athens.lobbies (invitation_token)
    WHERE status_id = 1;
