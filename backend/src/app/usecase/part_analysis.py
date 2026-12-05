import asyncio
import time
from dataclasses import dataclass, replace

from app.domain.geometry import Shape
from app.domain.part import Element, PartTask, Requirement, group_elements, is_precise
from app.domain.question import Question
from app.domain.reference import Catalog
from app.domain.report import GeometryReport, NormUse
from app.usecase.agents.geometry import GeometryAgent
from app.usecase.agents.requirements import RequirementsAgent
from app.usecase.blend_plan import BlendPlanner
from app.usecase.dto import RunInputs
from app.usecase.interface import StepModelReader
from app.usecase.matching import FeatureMatcher
from app.usecase.process_plan import ProcessPlan, ProcessPlanner
from app.usecase.steplog import StepLog


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyzedPart:
    catalog: Catalog
    requirements: tuple[Requirement, ...]
    elements: tuple[Element, ...]
    norms: tuple[NormUse, ...]
    geometry: GeometryReport
    shape: Shape
    process: ProcessPlan
    questions: tuple[Question, ...]


class PartAnalysis:
    def __init__(
        self,
        step_reader: StepModelReader,
        matcher: FeatureMatcher,
        process: ProcessPlanner,
        blends: BlendPlanner,
    ) -> None:
        self._step_reader = step_reader
        self._matcher = matcher
        self._process = process
        self._blends = blends

    async def run(
        self,
        inputs: RunInputs,
        catalog: Catalog,
        task: PartTask,
        requirements: tuple[Requirement, ...],
        log: StepLog,
    ) -> AnalyzedPart:
        shape, read_ms = log.timed(lambda: self._step_reader.read(inputs.step_text))
        started = time.perf_counter()
        match_plan = await self._matcher.plan(group_elements(requirements), shape)
        requirements = tuple(
            replace(r, measure=row.measure, upper_limit=row.upper_limit)
            if (row := match_plan.rows.get(r.requirement_id))
            else r
            for r in requirements
        )
        elements = tuple(
            replace(
                e,
                feature_type=match_plan.elements[e.element_id].feature_type or e.feature_type,
                strategy=match_plan.elements[e.element_id].strategy,
                precise=is_precise(e, catalog.policy.precision),
            )
            for e in group_elements(requirements)
        )
        geometry_agent = GeometryAgent()
        found = geometry_agent.inspect(shape, elements, match_plan)
        process, blends = await asyncio.gather(
            self._process.plan(elements, catalog), self._blends.plan(found[1], catalog)
        )
        agents_ms = int((time.perf_counter() - started) * 1000)

        norms, ms = log.timed(
            lambda: RequirementsAgent().run(catalog.norms, dict(catalog.policy.norm_topics))
        )
        log.add(
            "requirements",
            ms + agents_ms,
            {
                "norms": len(norms),
                "model": process.model + (" (cache)" if process.cached else ""),
                "shop_policy": catalog.policy.model,
                "shop_order": len(catalog.policy.order),
                "rejected_ids": len(process.dropped),
            },
            ("A02", "A04", "A05_02", "A05_03", "A06_01"),
            ("norms", "operation_chains", "setups", "operation_roles"),
        )

        geo, ms = log.timed(
            lambda: geometry_agent.report(
                shape, task, inputs.step_name, found, blends, match_plan.model
            )
        )
        geometry, geo_questions = geo
        log.add(
            "geometry",
            ms + read_ms + agents_ms,
            {
                "size": " x ".join(f"{v:g}" for v in geometry.size_mm),
                "matcher": match_plan.model + (" (cache)" if match_plan.cached else ""),
                "elements": len(elements),
                "matched": sum(1 for m in geometry.matches if m.status == "matched"),
                "extra_faces": len(geometry.extras),
            },
            ("A01", "A02", "A03"),
            ("part_card", "element_matches"),
        )
        return AnalyzedPart(
            catalog=catalog,
            requirements=requirements,
            elements=elements,
            norms=norms,
            geometry=geometry,
            shape=shape,
            process=process,
            questions=geo_questions,
        )
