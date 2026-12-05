from collections.abc import Mapping
from dataclasses import replace

from app.domain.element_match import ElementMatch, MatchStatus
from app.domain.extras import BLEND_KINDS, GROUPED_KINDS, ExtraFace, extra_faces
from app.domain.geometry import Shape
from app.domain.part import Element, PartTask
from app.domain.question import Question
from app.domain.recognition import match_element
from app.domain.report import GeometryReport
from app.usecase.blend_plan import BlendDecision
from app.usecase.matching import MatchPlan

SIZE_TOLERANCE_MM = 0.05


class GeometryAgent:
    def inspect(
        self, shape: Shape, elements: tuple[Element, ...], plan: MatchPlan
    ) -> tuple[tuple[ElementMatch, ...], tuple[ExtraFace, ...]]:
        matches = tuple(
            match_element(
                element,
                shape,
                plan.elements[element.element_id].strategy,
                plan.elements[element.element_id].face_ids,
                plan.elements[element.element_id].reason,
            )
            for element in elements
        )
        return matches, extra_faces(shape, matches)

    def report(
        self,
        shape: Shape,
        task: PartTask,
        source: str,
        found: tuple[tuple[ElementMatch, ...], tuple[ExtraFace, ...]],
        decisions: Mapping[str, BlendDecision],
        matcher: str,
    ) -> tuple[GeometryReport, tuple[Question, ...]]:
        matches = found[0]
        extras = tuple(_decided(e, decisions.get(e.face_id)) for e in found[1])
        questions: list[Question] = []
        for match in matches:
            if match.status == MatchStatus.MISSING:
                questions.append(
                    Question(
                        topic="geometry_missing",
                        operation_id=None,
                        text=f"{match.element_id}: элемент из требований не найден в STEP "
                        f"({match.evidence}). Уточните модель или строку A02.",
                    )
                )
            if match.status == MatchStatus.MISMATCH:
                questions.append(
                    Question(
                        topic="geometry_mismatch",
                        operation_id=None,
                        text=f"{match.element_id}: размеры модели расходятся с A02 "
                        f"({match.evidence}).",
                    )
                )
        for extra in extras:
            if extra.explained_by is None and extra.kind not in GROUPED_KINDS:
                questions.append(
                    Question(
                        topic="geometry_unexplained",
                        operation_id=None,
                        text=f"В модели есть поверхность {extra.face_id} ({extra.detail}) без "
                        "строки в A02. Нужны ли требования к ней?",
                    )
                )
        questions.extend(_grouped(extras, decisions))
        size = shape.box.size
        if any(abs(a - b) > SIZE_TOLERANCE_MM for a, b in zip(size, task.part_mm, strict=True)):
            questions.append(
                Question(
                    topic="geometry_envelope",
                    operation_id=None,
                    text=f"Габариты модели {size} не совпадают с заданием {task.part_mm}.",
                )
            )
        report = GeometryReport(
            source_file=source,
            entity_count=shape.entity_count,
            size_mm=size,
            matches=matches,
            extras=extras,
            matcher=matcher,
        )
        return report, tuple(questions)


GROUP_TEXT = {
    "hole_chamfer": "фаски отверстий (конусы, соосные отверстию): в A05_03 нет перехода "
    "для зенковки",
    "edge_fillet": "скругления кромок (торы и части цилиндров между гранями): в A05_03 нет "
    "перехода для них",
    "oblique_plane": "наклонные плоскости (фаски, скосы): операции A05_02 ведут обработку "
    "вдоль Z и по осям X/Y",
    "side_cylinder": "цилиндрические поверхности с осью не вдоль Z (боковые отверстия или "
    "радиусы): нужен переустанов, которого нет в A05_02",
    "cone": "конические поверхности (фаски отверстий, зенковки): в A05_03 нет перехода для них",
    "torus": "тороидальные поверхности (скругления кромок): в A05_03 нет перехода для них",
    "sphere": "сферические поверхности: в A05_03 нет перехода для них",
    "freeform": "поверхности свободной формы: распознаются только плоскости и цилиндры",
    "unexplained_floor": "горизонтальные плоскости на промежуточной высоте (возможен карман, "
    "паз или уступ)",
}
LISTED_FACES = 6


def _decided(extra: ExtraFace, decision: BlendDecision | None) -> ExtraFace:
    if decision is None:
        return extra
    where = f"{decision.operation_id}: " if decision.operation_id else ""
    return replace(extra, decision=f"{decision.action.value} {where}{decision.reason}".strip())


def _grouped(
    extras: tuple[ExtraFace, ...], decisions: Mapping[str, BlendDecision]
) -> list[Question]:
    questions: list[Question] = []
    for kind in GROUPED_KINDS:
        found = [
            e
            for e in extras
            if e.kind == kind
            and (kind in BLEND_KINDS or e.explained_by is None)
            and not ((d := decisions.get(e.face_id)) and d.settled)
        ]
        if not found:
            continue
        sizes = list(dict.fromkeys(e.detail for e in found))
        shown = "; ".join(sizes[:LISTED_FACES]) + (
            "; и другие" if len(sizes) > LISTED_FACES else ""
        )
        faces = ", ".join(e.face_id for e in found[:LISTED_FACES])
        why = "; ".join(
            dict.fromkeys(d.reason for e in found if (d := decisions.get(e.face_id)) and d.reason)
        )
        topic = "geometry_unexplained" if kind == "unexplained_floor" else "geometry_unsupported"
        questions.append(
            Question(
                topic=topic,
                operation_id=None,
                text=f"В модели: {GROUP_TEXT[kind]}. Поверхностей: {len(found)} ({faces}): "
                f"{shown}. Маршрут их не обрабатывает, нужны требования или решение технолога."
                + (f" Агент: {why}." if why else ""),
            )
        )
    return questions
