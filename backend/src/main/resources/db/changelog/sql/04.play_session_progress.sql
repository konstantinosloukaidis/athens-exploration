ALTER TABLE athens.play_sessions
    ADD COLUMN progress JSONB NOT NULL DEFAULT
        '{"activeThreadPosition":1,"completedLocationIds":[],"followUpAnswers":{},"finishedAt":null}'::jsonb;
