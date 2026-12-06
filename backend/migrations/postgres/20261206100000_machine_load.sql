-- migrate:up
ALTER TABLE machine ADD COLUMN load_pct double precision NOT NULL DEFAULT 0;
ALTER TABLE run ADD COLUMN load jsonb NOT NULL DEFAULT '{}'::jsonb;

-- migrate:down
ALTER TABLE run DROP COLUMN load;
ALTER TABLE machine DROP COLUMN load_pct;
