from app.domain.extras import GROUPED_KINDS, ExtraFace, extra_faces
from app.domain.geometry import Shape
from app.domain.part import Element, PartTask, Requirement, group_elements
from app.domain.question import Question
from app.domain.recognition import MatchStatus, match_element
from app.domain.report import GeometryReport

SIZE_TOLERANCE_MM = 0.05


class GeometryAgent:
    name = "geometry"

    def run(
        self, shape: Shape, requirements: tuple[Requirement, ...], task: PartTask, source: str
    ) -> tuple[tuple[Element, ...], GeometryReport, tuple[Question, ...]]:
        elements = group_elements(requirements)
        matches = tuple(match_element(element, shape) for element in elements)
        extras = extra_faces(shape, matches)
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
        questions.extend(_grouped(extras))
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
        )
        return elements, report, tuple(questions)


GROUP_TEXT = {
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


def _grouped(extras: tuple[ExtraFace, ...]) -> list[Question]:
    questions: list[Question] = []
    for kind in GROUPED_KINDS:
        faces = [e.face_id for e in extras if e.kind == kind and e.explained_by is None]
        if not faces:
            continue
        shown = ", ".join(faces[:LISTED_FACES]) + (" и другие" if len(faces) > LISTED_FACES else "")
        topic = "geometry_unexplained" if kind == "unexplained_floor" else "geometry_unsupported"
        questions.append(
            Question(
                topic=topic,
                operation_id=None,
                text=f"В модели без строк в A02: {GROUP_TEXT[kind]}. Поверхностей: {len(faces)} "
                f"({shown}). Маршрут их не обрабатывает, нужны требования или решение технолога.",
            )
        )
    return questions
