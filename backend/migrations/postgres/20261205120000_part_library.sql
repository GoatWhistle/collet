-- migrate:up
CREATE TABLE part (
    part_id text PRIMARY KEY,
    designation text NOT NULL,
    name text,
    material text,
    source text NOT NULL,
    created_at timestamptz NOT NULL,
    step_name text NOT NULL,
    step_text text NOT NULL,
    requirements bytea NOT NULL,
    task bytea,
    size_x_mm double precision,
    size_y_mm double precision,
    size_z_mm double precision,
    element_count integer NOT NULL,
    CONSTRAINT part_source_check CHECK (source IN ('case', 'upload'))
);

CREATE INDEX part_created_idx ON part (created_at DESC, part_id DESC);

ALTER TABLE run ADD COLUMN stored_part_id text
    CONSTRAINT run_stored_part_fk REFERENCES part (part_id) ON DELETE SET NULL;

CREATE INDEX run_stored_part_idx ON run (stored_part_id);

-- migrate:down
DROP INDEX run_stored_part_idx;
ALTER TABLE run DROP COLUMN stored_part_id;
DROP TABLE part;
