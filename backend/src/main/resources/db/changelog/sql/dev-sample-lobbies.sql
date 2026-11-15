-- Local-only sample data (changeSet context "local"). Never runs in prod or tests.
INSERT INTO athens.lobbies (mode_id, title, status_id, capacity, invitation_token)
SELECT mode.id, sample.title, status.id, 2, gen_random_uuid()::text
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
WHERE NOT EXISTS (SELECT 1 FROM athens.lobbies existing WHERE existing.title = sample.title);

-- Inactive Museum rows avoid the one-active-Museum-lobby index.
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
