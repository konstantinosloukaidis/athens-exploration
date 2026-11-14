ALTER TABLE athens.prepared_games RENAME COLUMN title_en TO title;
ALTER TABLE athens.prepared_games RENAME COLUMN description_en TO description;
ALTER TABLE athens.prepared_games DROP COLUMN title_el, DROP COLUMN description_el;

ALTER TABLE athens.prepared_locations RENAME COLUMN clue_en TO clue;
ALTER TABLE athens.prepared_locations DROP COLUMN clue_el;

ALTER TABLE athens.prepared_questions RENAME COLUMN prompt_en TO prompt;
ALTER TABLE athens.prepared_questions RENAME COLUMN answer_en TO answer;
ALTER TABLE athens.prepared_questions RENAME COLUMN explanation_en TO explanation;
ALTER TABLE athens.prepared_questions RENAME COLUMN provenance_en TO provenance;
ALTER TABLE athens.prepared_questions
    DROP COLUMN prompt_el, DROP COLUMN answer_el,
    DROP COLUMN explanation_el, DROP COLUMN provenance_el;

ALTER TABLE athens.prepared_answer_options RENAME COLUMN text_en TO text;
ALTER TABLE athens.prepared_answer_options DROP COLUMN text_el;

UPDATE athens.play_sessions AS session
SET snapshot = jsonb_set(session.snapshot, '{content}',
    (session.snapshot -> 'content') - ARRAY['titleEn', 'titleEl', 'descriptionEn', 'descriptionEl']
    || jsonb_build_object(
        'title', session.snapshot #> '{content,titleEn}',
        'description', session.snapshot #> '{content,descriptionEn}',
        'threads', (
            SELECT COALESCE(jsonb_agg(
                thread - 'locations' || jsonb_build_object('locations', (
                    SELECT COALESCE(jsonb_agg(
                        location - ARRAY['clueEn', 'clueEl']
                        || jsonb_build_object('clue', location -> 'clueEn')
                        ORDER BY location_position), '[]'::jsonb)
                    FROM jsonb_array_elements(thread -> 'locations')
                        WITH ORDINALITY AS locations(location, location_position)
                )) ORDER BY thread_position), '[]'::jsonb)
            FROM jsonb_array_elements(session.snapshot #> '{content,threads}')
                WITH ORDINALITY AS threads(thread, thread_position)
        ),
        'questions', (
            SELECT COALESCE(jsonb_agg(
                question - ARRAY[
                    'promptEn', 'promptEl', 'answerEn', 'answerEl',
                    'explanationEn', 'explanationEl', 'provenanceEn', 'provenanceEl', 'answerOptions'
                ] || jsonb_build_object(
                    'prompt', question -> 'promptEn',
                    'answer', question -> 'answerEn',
                    'explanation', question -> 'explanationEn',
                    'provenance', question -> 'provenanceEn',
                    'answerOptions', (
                        SELECT COALESCE(jsonb_agg(
                            option - ARRAY['textEn', 'textEl']
                            || jsonb_build_object('text', option -> 'textEn')
                            ORDER BY option_position), '[]'::jsonb)
                        FROM jsonb_array_elements(question -> 'answerOptions')
                            WITH ORDINALITY AS options(option, option_position)
                    )
                ) ORDER BY question_position), '[]'::jsonb)
            FROM jsonb_array_elements(session.snapshot #> '{content,questions}')
                WITH ORDINALITY AS questions(question, question_position)
        )
    ))
WHERE jsonb_exists(session.snapshot -> 'content', 'titleEn');
