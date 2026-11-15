ALTER TABLE athens.lobbies
    ADD COLUMN selected_game_id BIGINT REFERENCES athens.prepared_games (id),
    ADD COLUMN selected_game_version INTEGER,
    ADD COLUMN follow_ups_enabled BOOLEAN,
    ADD COLUMN invitation_token VARCHAR(36);

UPDATE athens.lobbies
SET invitation_token = gen_random_uuid()::text
WHERE invitation_token IS NULL;

ALTER TABLE athens.lobbies
    ALTER COLUMN invitation_token SET NOT NULL,
    ADD CONSTRAINT lobbies_game_selection_pair
        CHECK ((selected_game_id IS NULL) = (selected_game_version IS NULL));

CREATE UNIQUE INDEX lobbies_invitation_token_key ON athens.lobbies (invitation_token);

ALTER TABLE athens.lobby_memberships
    ADD COLUMN ready BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN team_number INTEGER;

-- mode_id = 2 is MUSEUM: fresh-schema IDs depend on CITY being seeded before MUSEUM.
WITH numbered AS (
    SELECT id,
           CASE WHEN mode_id = 2
                THEN row_number() OVER (PARTITION BY lobby_id ORDER BY joined_at, id)::INTEGER
                ELSE 1
           END AS team_number
    FROM athens.lobby_memberships
)
UPDATE athens.lobby_memberships AS membership
SET team_number = numbered.team_number,
    ready = membership.mode_id = 2
FROM numbered
WHERE membership.id = numbered.id;

ALTER TABLE athens.lobby_memberships
    ALTER COLUMN team_number SET NOT NULL,
    ALTER COLUMN ready DROP DEFAULT;

CREATE SEQUENCE athens.play_sessions_id_seq INCREMENT BY 1;

CREATE TABLE athens.play_sessions (
    id BIGINT PRIMARY KEY DEFAULT nextval('athens.play_sessions_id_seq'),
    lobby_id BIGINT NOT NULL UNIQUE REFERENCES athens.lobbies (id) ON DELETE CASCADE,
    snapshot JSONB NOT NULL,
    started_at TIMESTAMPTZ NOT NULL,
    deadline TIMESTAMPTZ NOT NULL,
    CONSTRAINT play_sessions_deadline_after_start CHECK (deadline > started_at)
);
