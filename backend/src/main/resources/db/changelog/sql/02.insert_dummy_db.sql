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
SELECT account.id, role.id
FROM athens.accounts account
JOIN athens.roles role ON role.name = 'USER'
WHERE account.email = 'user@athens.test'
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO athens.account_role (account_id, role_id)
SELECT account.id, role.id
FROM athens.accounts account
JOIN athens.roles role ON role.name = 'ADMIN'
WHERE account.email = 'admin@athens.test'
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO athens.lobbies (mode_id, title, status_id, capacity, invitation_token)
SELECT mode.id,
       sample.title,
       status.id,
       2,
       substr(md5(sample.title), 1, 8)
FROM (VALUES
    ('Sample: City - Waiting (user GM)', 'CITY', 'WAITING'),
    ('Sample: City - Waiting (admin GM)', 'CITY', 'WAITING'),
    ('Sample: City - Playing', 'CITY', 'PLAYING'),
    ('Sample: City - Finished', 'CITY', 'FINISHED'),
    ('Sample: Museum - Waiting', 'MUSEUM', 'WAITING'),
    ('Sample: Museum - Cancelled', 'MUSEUM', 'CANCELLED')
) AS sample (title, mode_name, status_name)
JOIN athens.game_modes mode ON mode.name = sample.mode_name
JOIN athens.lobby_statuses status ON status.name = sample.status_name
WHERE NOT EXISTS (
    SELECT 1 FROM athens.lobbies existing WHERE existing.title = sample.title
);

INSERT INTO athens.lobby_memberships
    (lobby_id, account_id, mode_id, active, is_game_master, ready, team_number)
SELECT lobby.id, account.id, lobby.mode_id, sample.active, sample.gm, sample.ready, sample.team
FROM (VALUES
    ('Sample: City - Waiting (user GM)', 'user@athens.test', TRUE, TRUE, TRUE, 1),
    ('Sample: City - Waiting (admin GM)', 'admin@athens.test', TRUE, TRUE, TRUE, 1),
    ('Sample: City - Playing', 'user@athens.test', TRUE, TRUE, TRUE, 1),
    ('Sample: City - Playing', 'admin@athens.test', TRUE, FALSE, TRUE, 1),
    ('Sample: City - Finished', 'user@athens.test', TRUE, TRUE, TRUE, 1),
    ('Sample: City - Finished', 'admin@athens.test', TRUE, FALSE, TRUE, 1),
    ('Sample: Museum - Waiting', 'user@athens.test', TRUE, TRUE, TRUE, 1),
    ('Sample: Museum - Waiting', 'admin@athens.test', TRUE, FALSE, TRUE, 2),
    ('Sample: Museum - Cancelled', 'user@athens.test', FALSE, FALSE, FALSE, 1)
) AS sample (lobby_title, email, active, gm, ready, team)
JOIN athens.lobbies lobby ON lobby.title = sample.lobby_title
JOIN athens.accounts account ON account.email = sample.email
ON CONFLICT (account_id, lobby_id) DO NOTHING;
