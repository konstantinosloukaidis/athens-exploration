INSERT INTO athens.prepared_games (id, version, mode_id, title, description, available, demo)
VALUES
    (1,  1, 1, 'Dummy: The Lost Treasure', 'Dummy: Embark on a thrilling adventure to find the lost treasure of Captain Blackbeard. Solve puzzles, uncover secrets, and navigate through treacherous waters to claim the ultimate prize.', TRUE, TRUE);

INSERT INTO athens.prepared_threads (id, game_id, position)
VALUES
    (1, 1, 1),
    (2, 1, 2);

INSERT INTO athens.prepared_locations (id, game_id, thread_id, position, latitude, longitude, arrival_radius_meters, clue, site_validated)
VALUES
    (1, 1, 1, 1, 34.052235, -118.243683, 50, 'Dummy: Start your journey at the old lighthouse. Look for the hidden key under the third step.', TRUE),
    (2, 1, 1, 2, 34.052500, -118.244000, 50, 'Dummy: Head to the abandoned shipyard. The next clue is hidden inside the captain\`s cabin.', TRUE);

INSERT INTO athens.prepared_questions (id, game_id, location_id, position, prompt, answer, explanation, provenance)
VALUES
    (1, 1, 1, 1, 'Dummy: What is the first clue?', 'Dummy: The hidden key under the third step.', 'Dummy: The clue is hidden under the third step of the old lighthouse.', 'Dummy: Created for testing purposes');

INSERT INTO athens.prepared_answer_options (id, question_id, position, text, correct)
VALUES
    (1, 1, 1, 'Dummy: The hidden key under the third step.', TRUE),
    (2, 1, 2, 'Dummy: The treasure map in the lighthouse tower.', FALSE),
    (3, 1, 3, 'Dummy: The message in a bottle on the beach.', FALSE);