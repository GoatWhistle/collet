import hashlib
from dataclasses import dataclass
from typing import Any

from app.domain.errors import LanguageModelUnavailable, ModelFailure
from app.domain.inference import Effort, StructuredRequest, Tier
from app.domain.needs import AGENT_RULE, ElementChain
from app.domain.part import Element
from app.domain.policy import OrderKind, OrderRule, ToolKind
from app.domain.reference import Catalog
from app.domain.route_graph import PART_SOURCE
from app.usecase.interface import LanguageModel, Logger
from app.usecase.process_prompt import PROCESS_SCHEMA, SYSTEM, process_prompt


@dataclass(frozen=True, slots=True, kw_only=True)
class ProcessPlan:
    chains: dict[str, tuple[ElementChain, ...]]
    setups: dict[str, str]
    order: tuple[OrderRule, ...]
    model: str
    cached: bool = False
    dropped: tuple[str, ...] = ()


class ProcessPlanner:
    def __init__(self, model: LanguageModel | None, logger: Logger) -> None:
        self._model = model
        self._logger = logger
        self._cache: dict[str, ProcessPlan] = {}

    async def plan(self, elements: tuple[Element, ...], catalog: Catalog) -> ProcessPlan:
        if self._model is None:
            raise LanguageModelUnavailable()
        prompt = process_prompt(elements, catalog)
        key = hashlib.sha256(prompt.encode()).hexdigest()
        stored = self._cache.get(key)
        if stored is not None:
            return ProcessPlan(
                chains=stored.chains,
                setups=stored.setups,
                order=stored.order,
                model=stored.model,
                cached=True,
                dropped=stored.dropped,
            )
        completion = await self._model.complete(
            StructuredRequest(
                system=SYSTEM,
                prompt=prompt,
                schema=PROCESS_SCHEMA,
                tier=Tier.SMART,
                effort=Effort.MEDIUM,
            )
        )
        plan = _validated(completion.output, elements, catalog, completion.usage.model)
        self._logger.info(
            "process_planned",
            model=plan.model,
            duration_ms=completion.usage.duration_ms,
            dropped=len(plan.dropped),
        )
        self._cache[key] = plan
        return plan


def _validated(
    output: dict[str, Any], elements: tuple[Element, ...], catalog: Catalog, model: str
) -> ProcessPlan:
    operations = {o.operation_id for o in catalog.operations}
    rules = {r.rule_id for r in catalog.rules}
    fixtures = {t.resource_id for t in catalog.policy.tools if t.kind == ToolKind.FIXTURE}
    dropped: list[str] = []

    def known(value: object, allowed: set[str]) -> str | None:
        if value is None:
            return None
        if str(value) in allowed:
            return str(value)
        dropped.append(str(value))
        return None

    chains: dict[str, tuple[ElementChain, ...]] = {}
    for item in _list(output, "elements"):
        found: list[ElementChain] = []
        for chain in item.get("chains") or ():
            ids = tuple(
                op for op in (known(o, operations) for o in chain.get("operation_ids") or ()) if op
            )
            if ids:
                rule = str(chain.get("rule_id"))
                found.append(
                    ElementChain(
                        rule_id=rule if rule in rules else AGENT_RULE,
                        operation_ids=ids,
                        reason=str(chain.get("reason") or ""),
                    )
                )
        chains[str(item.get("element_id"))] = tuple(found)
    setups: dict[str, str] = {}
    for item in _list(output, "setups"):
        operation_id = known(item.get("operation_id"), operations)
        if operation_id is None:
            continue
        held = [f for f in (known(x, fixtures) for x in item.get("fixture_ids") or ()) if f]
        text = str(item.get("text") or "").strip().rstrip(".")
        missing = [f for f in held if f not in text]
        setups[operation_id] = f"{text} ({', '.join(missing)})" if missing else text
    order = tuple(
        OrderRule(
            before=before,
            after=after,
            kind=OrderKind.ORDER,
            source=PART_SOURCE,
            reason=str(item.get("reason") or ""),
            datum=bool(item.get("datum")),
        )
        for item in _list(output, "order")
        if (before := known(item.get("before"), operations))
        and (after := known(item.get("after"), operations))
        and before != after
    )
    return ProcessPlan(
        chains={e.element_id: chains.get(e.element_id, ()) for e in elements},
        setups=setups,
        order=order,
        model=model,
        dropped=tuple(dropped),
    )


def _list(output: dict[str, Any], key: str) -> list[dict[str, Any]]:
    value = output.get(key)
    if not isinstance(value, list):
        raise ModelFailure(f"Language model failed: process plan has no {key}")
    return [item for item in value if isinstance(item, dict)]
