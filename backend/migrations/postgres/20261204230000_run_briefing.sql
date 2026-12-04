-- migrate:up
CREATE TABLE run_briefing (
    run_id text NOT NULL REFERENCES run (run_id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL,
    model text NOT NULL,
    summary text NOT NULL,
    stations jsonb NOT NULL,
    attention jsonb NOT NULL,
    CONSTRAINT run_briefing_pk PRIMARY KEY (run_id)
);

-- migrate:down
DROP TABLE run_briefing;
