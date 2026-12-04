-- migrate:up
ALTER TABLE run ADD COLUMN status text NOT NULL DEFAULT 'completed';
ALTER TABLE run ADD COLUMN mode text NOT NULL DEFAULT 'auto';
ALTER TABLE run ADD COLUMN directives jsonb NOT NULL DEFAULT '[]';

CREATE TABLE run_message (
    message_id text PRIMARY KEY,
    thread_id text NOT NULL REFERENCES run (run_id) ON DELETE CASCADE,
    run_id text NOT NULL REFERENCES run (run_id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL,
    role text NOT NULL,
    body text NOT NULL,
    payload jsonb NOT NULL
);

CREATE INDEX run_message_thread_idx ON run_message (thread_id, created_at, message_id);

-- migrate:down
DROP TABLE run_message;
ALTER TABLE run DROP COLUMN directives;
ALTER TABLE run DROP COLUMN mode;
ALTER TABLE run DROP COLUMN status;
