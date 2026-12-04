from app.domain.geometry import Shape
from app.domain.part import Element, PartTask, Requirement, group_elements
from app.domain.recognition import MatchStatus, extra_faces, match_element
from app.domain.report import GeometryReport, Question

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
            if extra.explained_by is None:
                questions.append(
                    Question(
                        topic="geometry_unexplained",
                        operation_id=None,
                        text=f"В модели есть поверхность {extra.face_id} ({extra.detail}) без "
                        "строки в A02. Нужны ли требования к ней?",
                    )
                )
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
