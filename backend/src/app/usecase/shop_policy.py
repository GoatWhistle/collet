from dataclasses import dataclass, replace
from typing import Any

from app.domain.errors import LanguageModelUnavailable, ModelFailure
from app.domain.inference import Effort, StructuredRequest, Tier
from app.domain.policy import (
    OperationRoles,
    OrderKind,
    OrderRule,
    PolicySources,
    Precision,
    ShopPolicy,
    Stage,
    ToolKind,
    ToolRole,
    TransitionTraits,
)
from app.domain.reference import Catalog, FeatureRule, Norm
from app.usecase.interface import LanguageModel, Logger
from app.usecase.shop_policy_prompt import SHOP_POLICY_SCHEMA, SYSTEM, shop_policy_prompt


@dataclass(frozen=True, slots=True, kw_only=True)
class ShopRules:
    catalog: Catalog
    sources: PolicySources


class ShopPolicyReader:
    def __init__(self, model: LanguageModel | None, logger: Logger) -> None:
        self._model = model
        self._logger = logger

    async def read(self, catalog: Catalog, sources: PolicySources) -> ShopRules:
        if self._model is None:
            raise LanguageModelUnavailable()
        completion = await self._model.complete(
            StructuredRequest(
                system=SYSTEM,
                prompt=shop_policy_prompt(sources.norms_text, sources.rules_text, catalog),
                schema=SHOP_POLICY_SCHEMA,
                tier=Tier.SMART,
                effort=Effort.MEDIUM,
            )
        )
        parsed = _parsed(completion.output, catalog, completion.usage.model)
        self._logger.info(
            "shop_policy_read",
            model=completion.usage.model,
            duration_ms=completion.usage.duration_ms,
            norms=len(parsed.norms),
            rules=len(parsed.rules),
            order=len(parsed.policy.order),
        )
        return ShopRules(catalog=parsed, sources=sources)


def _parsed(output: dict[str, Any], catalog: Catalog, model: str) -> Catalog:
    operations = {o.operation_id for o in catalog.operations}
    resources = {r.resource_id for r in catalog.resources}
    transitions = {t.transition_id for t in catalog.transitions}

    def known(value: object) -> str | None:
        return str(value) if isinstance(value, str) and value in operations else None

    norms = tuple(
        Norm(norm_id=str(n["norm_id"]), section=str(n.get("section") or ""), text=str(n["text"]))
        for n in _list(output, "norms")
        if n.get("norm_id") and n.get("text")
    )
    rules = tuple(
        FeatureRule(
            rule_id=str(r["rule_id"]),
            feature_type=str(r.get("feature_type") or "").lower(),
            precision_only=bool(r.get("precision_only")),
            operation_ids=ids,
            rationale=str(r.get("rationale") or ""),
        )
        for r in _list(output, "rules")
        if r.get("rule_id")
        and (ids := tuple(o for o in (known(x) for x in r.get("operation_ids") or ()) if o))
    )
    roles = output.get("roles") or {}
    precision = output.get("precision") or {}
    order = tuple(
        OrderRule(
            before=before,
            after=after,
            kind=OrderKind(str(o.get("kind"))),
            source=str(o.get("source") or ""),
            reason=str(o.get("reason") or ""),
            datum=bool(o.get("datum")),
        )
        for o in _list(output, "order")
        if (before := known(o.get("before")))
        and (after := known(o.get("after")))
        and before != after
        and o.get("kind") in {k.value for k in OrderKind}
    )
    policy = ShopPolicy(
        roles=OperationRoles(
            transport=known(roles.get("transport")),
            deburr=known(roles.get("deburr")),
            control=known(roles.get("control")),
        ),
        precision=Precision(
            diameter_tolerance_mm=_number(precision.get("diameter_tolerance_mm")),
            roughness_um=_number(precision.get("roughness_um")),
        ),
        order=order,
        norm_topics=tuple(
            (str(n["norm_id"]), str(n["topic"]))
            for n in _list(output, "norms")
            if n.get("norm_id") and n.get("topic")
        ),
        tools=tuple(
            ToolRole(
                resource_id=str(t["resource_id"]),
                kind=ToolKind(str(t["kind"])),
                holds=tuple(str(h) for h in t.get("holds") or () if h in resources),
            )
            for t in _list(output, "tools")
            if t.get("resource_id") in resources and t.get("kind") in {k.value for k in ToolKind}
        ),
        transitions=tuple(
            TransitionTraits(
                transition_id=str(t["transition_id"]),
                stage=Stage(str(t["stage"])),
                resetup=bool(t.get("resetup")),
                pre_ream=bool(t.get("pre_ream")),
            )
            for t in _list(output, "transitions")
            if t.get("transition_id") in transitions and t.get("stage") in {s.value for s in Stage}
        ),
        machining_machines=tuple(
            m for m in _strings(output, "machining_machines") if catalog.machine(m) is not None
        ),
        sequence=tuple(dict.fromkeys(o for o in _strings(output, "sequence") if o in operations)),
        finish_allowance_mm=_number(output.get("finish_allowance_mm")),
        model=model,
    )
    if not norms:
        raise ModelFailure("Language model failed: no norms were read from A04")
    return replace(catalog, norms=norms, rules=rules, policy=policy)


def _number(value: object) -> float | None:
    return float(value) if isinstance(value, int | float) and not isinstance(value, bool) else None


def _strings(output: dict[str, Any], key: str) -> list[str]:
    value = output.get(key)
    return [str(v) for v in value] if isinstance(value, list) else []


def _list(output: dict[str, Any], key: str) -> list[dict[str, Any]]:
    value = output.get(key)
    if not isinstance(value, list):
        raise ModelFailure(f"Language model failed: shop policy has no {key}")
    return [item for item in value if isinstance(item, dict)]
