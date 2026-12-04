-- migrate:up
CREATE TABLE machine (
    machine_id text PRIMARY KEY,
    position integer NOT NULL,
    model text NOT NULL,
    equipment_type text NOT NULL,
    cnc_type text NOT NULL,
    available boolean NOT NULL,
    operation_ids text[] NOT NULL,
    capacity_x_mm double precision NOT NULL,
    capacity_y_mm double precision NOT NULL,
    capacity_z_mm double precision NOT NULL,
    tool_slots integer NOT NULL,
    max_spindle_rpm double precision,
    max_feed_mm_min double precision,
    positioning_limit_mm double precision,
    constraints text NOT NULL
);

CREATE TABLE operation (
    operation_id text PRIMARY KEY,
    position integer NOT NULL,
    name text NOT NULL,
    method text NOT NULL,
    machine_ids text[] NOT NULL,
    transition_ids text[] NOT NULL,
    control text NOT NULL,
    measurement_ids text[] NOT NULL,
    setup_min double precision NOT NULL,
    piece_min double precision NOT NULL,
    note text NOT NULL
);

CREATE TABLE transition (
    transition_id text PRIMARY KEY,
    position integer NOT NULL,
    operation_id text NOT NULL,
    action text NOT NULL,
    tool_id text,
    fixture_ids text[] NOT NULL,
    cutting_mode_id text
);

CREATE TABLE resource (
    resource_id text PRIMARY KEY,
    position integer NOT NULL,
    category text NOT NULL,
    description text NOT NULL,
    diameter_mm double precision,
    work_length_mm double precision,
    machine_ids text[] NOT NULL,
    note text NOT NULL
);

CREATE TABLE cutting_mode (
    cutting_mode_id text PRIMARY KEY,
    position integer NOT NULL,
    material text NOT NULL,
    tool_id text NOT NULL,
    machine_ids text[] NOT NULL,
    rpm_min double precision NOT NULL,
    rpm_max double precision NOT NULL,
    feed_min double precision NOT NULL,
    feed_max double precision NOT NULL,
    depth_min double precision,
    depth_max double precision,
    note text NOT NULL
);

CREATE TABLE norm (
    norm_id text PRIMARY KEY,
    position integer NOT NULL,
    section text NOT NULL,
    body text NOT NULL
);

CREATE TABLE feature_rule (
    rule_id text PRIMARY KEY,
    position integer NOT NULL,
    feature_type text NOT NULL,
    precision_only boolean NOT NULL,
    operation_ids text[] NOT NULL,
    rationale text NOT NULL
);

CREATE TABLE machine_reading (
    machine_id text NOT NULL,
    taken_at timestamptz NOT NULL,
    state text NOT NULL,
    operating_hours double precision NOT NULL,
    spindle_load_pct double precision NOT NULL,
    spindle_temp_c double precision NOT NULL,
    vibration_rms_mm_s double precision NOT NULL,
    warning_count integer NOT NULL,
    CONSTRAINT machine_reading_pk PRIMARY KEY (machine_id, taken_at)
);

CREATE TABLE machine_event (
    event_id text PRIMARY KEY,
    machine_id text NOT NULL,
    started_at timestamptz NOT NULL,
    ended_at timestamptz NOT NULL,
    event_type text NOT NULL,
    cause_code text NOT NULL
);

CREATE TABLE forecast_model (
    version text PRIMARY KEY,
    trained_at timestamptz NOT NULL,
    model jsonb NOT NULL,
    metrics jsonb NOT NULL,
    test_points jsonb NOT NULL
);

CREATE TABLE run (
    run_id text PRIMARY KEY,
    parent_run_id text REFERENCES run (run_id),
    created_at timestamptz NOT NULL,
    part_id text NOT NULL,
    source text NOT NULL,
    step_name text NOT NULL,
    step_text text NOT NULL,
    requirements bytea NOT NULL,
    task bytea NOT NULL,
    readings bytea,
    availability jsonb NOT NULL,
    report jsonb NOT NULL
);

CREATE INDEX run_created_idx ON run (created_at DESC, run_id DESC);

CREATE TABLE run_document (
    run_id text NOT NULL REFERENCES run (run_id) ON DELETE CASCADE,
    kind text NOT NULL,
    filename text NOT NULL,
    media_type text NOT NULL,
    content bytea NOT NULL,
    CONSTRAINT run_document_pk PRIMARY KEY (run_id, kind)
);

-- migrate:down
DROP TABLE run_document;
DROP TABLE run;
DROP TABLE forecast_model;
DROP TABLE machine_event;
DROP TABLE machine_reading;
DROP TABLE feature_rule;
DROP TABLE norm;
DROP TABLE cutting_mode;
DROP TABLE resource;
DROP TABLE transition;
DROP TABLE operation;
DROP TABLE machine;
