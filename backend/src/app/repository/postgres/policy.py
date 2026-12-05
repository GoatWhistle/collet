import json
from datetime import datetime

from psycopg import AsyncConnection, AsyncCursor
from psycopg.rows import DictRow
from psycopg.types.json import Jsonb

from app.domain.policy import (
    OperationRoles,
    OrderKind,
    OrderRule,
    PolicySources,
    Precision,
    ShopPolicy,
)
from app.domain.reference import Catalog

CLEAR_RULES = ("DELETE FROM norm", "DELETE FROM feature_rule")
INSERT_NORM = "INSERT INTO norm (norm_id, position, section, body) VALUES (%s, %s, %s, %s)"
INSERT_RULE = """
INSERT INTO feature_rule (rule_id, position, feature_type, precision_only, operation_ids,
    rationale)
VALUES (%s, %s, %s, %s, %s, %s)
"""
UPSERT_POLICY = """
INSERT INTO shop_policy (policy_id, norms_name, norms_text, rules_name, rules_text, document,
    model, created_at)
VALUES (1, %s, %s, %s, %s, %s, %s, %s)
ON CONFLICT (policy_id) DO UPDATE SET norms_name = EXCLUDED.norms_name,
    norms_text = EXCLUDED.norms_text, rules_name = EXCLUDED.rules_name,
    rules_text = EXCLUDED.rules_text, document = EXCLUDED.document, model = EXCLUDED.model,
    created_at = EXCLUDED.created_at
"""
SELECT_POLICY = "SELECT * FROM shop_policy WHERE policy_id = 1"


async def write_shop_rules(
    cur: AsyncCursor[DictRow], catalog: Catalog, sources: PolicySources, at: datetime
) -> None:
    for statement in CLEAR_RULES:
        await cur.execute(statement)
    await cur.executemany(
        INSERT_NORM, [(n.norm_id, i, n.section, n.text) for i, n in enumerate(catalog.norms)]
    )
    await cur.executemany(
        INSERT_RULE,
        [
            (r.rule_id, i, r.feature_type, r.precision_only, list(r.operation_ids), r.rationale)
            for i, r in enumerate(catalog.rules)
        ],
    )
    policy = catalog.policy
    await cur.execute(
        UPSERT_POLICY,
        (
            sources.norms_name,
            sources.norms_text,
            sources.rules_name,
            sources.rules_text,
            Jsonb(_document(policy)),
            policy.model,
            at,
        ),
    )


async def read_policy(db: AsyncConnection[DictRow]) -> tuple[ShopPolicy, PolicySources] | None:
    async with db.cursor() as cur:
        await cur.execute(SELECT_POLICY)
        row = await cur.fetchone()
    if row is None:
        return None
    document = row["document"]
    if isinstance(document, str):
        document = json.loads(document)
    sources = PolicySources(
        norms_name=row["norms_name"],
        norms_text=row["norms_text"],
        rules_name=row["rules_name"],
        rules_text=row["rules_text"],
    )
    return _policy(document, row["model"]), sources


def _document(policy: ShopPolicy) -> dict[str, object]:
    return {
        "roles": {
            "transport": policy.roles.transport,
            "deburr": policy.roles.deburr,
            "control": policy.roles.control,
        },
        "precision": {
            "diameter_tolerance_mm": policy.precision.diameter_tolerance_mm,
            "roughness_um": policy.precision.roughness_um,
        },
        "order": [
            {
                "before": o.before,
                "after": o.after,
                "kind": o.kind.value,
                "source": o.source,
                "reason": o.reason,
            }
            for o in policy.order
        ],
        "norm_topics": [list(pair) for pair in policy.norm_topics],
    }


def _policy(document: dict[str, object], model: str) -> ShopPolicy:
    roles = document.get("roles")
    precision = document.get("precision")
    order = document.get("order")
    topics = document.get("norm_topics")
    assert isinstance(roles, dict) and isinstance(precision, dict)
    assert isinstance(order, list) and isinstance(topics, list)
    return ShopPolicy(
        roles=OperationRoles(
            transport=roles.get("transport"),
            deburr=roles.get("deburr"),
            control=roles.get("control"),
        ),
        precision=Precision(
            diameter_tolerance_mm=precision.get("diameter_tolerance_mm"),
            roughness_um=precision.get("roughness_um"),
        ),
        order=tuple(
            OrderRule(
                before=o["before"],
                after=o["after"],
                kind=OrderKind(o["kind"]),
                source=o["source"],
                reason=o["reason"],
            )
            for o in order
        ),
        norm_topics=tuple((str(n), str(t)) for n, t in topics),
        model=model,
    )
