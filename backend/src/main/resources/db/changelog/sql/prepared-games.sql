CREATE TABLE athens.prepared_games (
    id UUID PRIMARY KEY,
    version INTEGER NOT NULL CHECK (version > 0),
    mode_id UUID NOT NULL REFERENCES athens.game_modes (id),
    title_en VARCHAR(200) NOT NULL,
    title_el VARCHAR(200) NOT NULL,
    description_en TEXT NOT NULL,
    description_el TEXT NOT NULL,
    available BOOLEAN NOT NULL DEFAULT FALSE,
    demo BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE athens.prepared_threads (
    id UUID PRIMARY KEY,
    game_id UUID NOT NULL REFERENCES athens.prepared_games (id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position > 0),
    CONSTRAINT prepared_threads_game_position_key UNIQUE (game_id, position),
    CONSTRAINT prepared_threads_game_id_key UNIQUE (game_id, id)
);

CREATE TABLE athens.prepared_locations (
    id UUID PRIMARY KEY,
    game_id UUID NOT NULL,
    thread_id UUID NOT NULL,
    position INTEGER NOT NULL CHECK (position > 0),
    latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    arrival_radius_meters INTEGER NOT NULL CHECK (arrival_radius_meters > 0),
    clue_en TEXT NOT NULL,
    clue_el TEXT NOT NULL,
    site_validated BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT prepared_locations_thread_position_key UNIQUE (thread_id, position),
    CONSTRAINT prepared_locations_game_id_key UNIQUE (game_id, id),
    CONSTRAINT prepared_locations_game_thread_fk
        FOREIGN KEY (game_id, thread_id)
        REFERENCES athens.prepared_threads (game_id, id) ON DELETE CASCADE
);

CREATE TABLE athens.prepared_questions (
    id UUID PRIMARY KEY,
    game_id UUID NOT NULL REFERENCES athens.prepared_games (id) ON DELETE CASCADE,
    location_id UUID,
    position INTEGER NOT NULL CHECK (position > 0),
    prompt_en TEXT NOT NULL,
    prompt_el TEXT NOT NULL,
    answer_en TEXT NOT NULL,
    answer_el TEXT NOT NULL,
    explanation_en TEXT NOT NULL,
    explanation_el TEXT NOT NULL,
    provenance_en TEXT NOT NULL,
    provenance_el TEXT NOT NULL,
    CONSTRAINT prepared_questions_game_position_key UNIQUE (game_id, position),
    CONSTRAINT prepared_questions_game_location_fk
        FOREIGN KEY (game_id, location_id)
        REFERENCES athens.prepared_locations (game_id, id) ON DELETE CASCADE
);

CREATE TABLE athens.prepared_answer_options (
    id UUID PRIMARY KEY,
    question_id UUID NOT NULL REFERENCES athens.prepared_questions (id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position > 0),
    text_en TEXT NOT NULL,
    text_el TEXT NOT NULL,
    correct BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT prepared_answer_options_question_position_key UNIQUE (question_id, position)
);
