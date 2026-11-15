CREATE SEQUENCE athens.prepared_games_id_seq INCREMENT BY 1;

CREATE TABLE athens.prepared_games (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.prepared_games_id_seq'),
    version INTEGER NOT NULL CHECK (version > 0),
    mode_id BIGINT NOT NULL REFERENCES athens.game_modes (id),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    available BOOLEAN NOT NULL DEFAULT FALSE,
    demo BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE SEQUENCE athens.prepared_threads_id_seq INCREMENT BY 1;

CREATE TABLE athens.prepared_threads (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.prepared_threads_id_seq'),
    game_id BIGINT NOT NULL REFERENCES athens.prepared_games (id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position > 0),
    CONSTRAINT prepared_threads_game_position_key UNIQUE (game_id, position),
    CONSTRAINT prepared_threads_game_id_key UNIQUE (game_id, id)
);

CREATE SEQUENCE athens.prepared_locations_id_seq INCREMENT BY 1;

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
    CONSTRAINT prepared_locations_thread_position_key UNIQUE (thread_id, position),
    CONSTRAINT prepared_locations_game_id_key UNIQUE (game_id, id),
    CONSTRAINT prepared_locations_game_thread_fk
        FOREIGN KEY (game_id, thread_id)
        REFERENCES athens.prepared_threads (game_id, id) ON DELETE CASCADE
);

CREATE SEQUENCE athens.prepared_questions_id_seq INCREMENT BY 1;

CREATE TABLE athens.prepared_questions (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.prepared_questions_id_seq'),
    game_id BIGINT NOT NULL REFERENCES athens.prepared_games (id) ON DELETE CASCADE,
    location_id BIGINT,
    position INTEGER NOT NULL CHECK (position > 0),
    prompt TEXT NOT NULL,
    answer TEXT NOT NULL,
    explanation TEXT NOT NULL,
    provenance TEXT NOT NULL,
    CONSTRAINT prepared_questions_game_position_key UNIQUE (game_id, position),
    CONSTRAINT prepared_questions_game_location_fk
        FOREIGN KEY (game_id, location_id)
        REFERENCES athens.prepared_locations (game_id, id) ON DELETE CASCADE
);

CREATE SEQUENCE athens.prepared_answer_options_id_seq INCREMENT BY 1;

CREATE TABLE athens.prepared_answer_options (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.prepared_answer_options_id_seq'),
    question_id BIGINT NOT NULL REFERENCES athens.prepared_questions (id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position > 0),
    text TEXT NOT NULL,
    correct BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT prepared_answer_options_question_position_key UNIQUE (question_id, position)
);
