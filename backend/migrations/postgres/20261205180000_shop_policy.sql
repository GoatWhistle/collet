-- migrate:up
CREATE TABLE shop_policy (
    policy_id smallint PRIMARY KEY DEFAULT 1,
    norms_name text NOT NULL,
    norms_text text NOT NULL,
    rules_name text NOT NULL,
    rules_text text NOT NULL,
    document jsonb NOT NULL,
    model text NOT NULL,
    created_at timestamptz NOT NULL,
    CONSTRAINT shop_policy_single CHECK (policy_id = 1)
);

-- migrate:down
DROP TABLE shop_policy;
