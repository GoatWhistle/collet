import json

from app.domain.geometry import Box, Shape
from app.domain.inference import JsonSchema
from app.domain.part import Element, Measure, Strategy

SYSTEM = (
    "You are a process engineer who reads a part drawing table (A02) and a B-rep model of the "
    "same part. Each A02 element is a group of requirement rows with one element_id. Match every "
    "element to the model faces that realise it and choose how it is measured. Strategies: "
    "base - a datum plane given by the locator (x=0, y=0 or z=0); envelope - overall size of the "
    "part; hole - a cylindrical feature measured on its cylinder face (through or blind hole, "
    "counterbore, cylindrical step or boss), face_ids holds that cylinder; pocket - a closed "
    "recess with a flat floor, face_ids holds the floor plane; step - an open shoulder or slot "
    "with a flat floor, face_ids holds the floor plane; absent - nothing in the model realises "
    "the element. Rows that only add roughness, form or position tolerances belong to the "
    "element of the same element_id. Use only face ids from the input. Coordinates are mm; z "
    "grows from the bottom datum to the top. reason: one short Russian sentence that names the "
    "faces and the numbers that decided the match. feature_type: the feature type of the row "
    "that defines the element, not of a roughness or tolerance row. rows: for every row its "
    "requirement_id, the quantity it sets as measure (size_x, size_y, size_z for the overall "
    "size; diameter, axis_x, axis_y of a cylinder; width_x, length_y, depth_from_top, "
    "depth_from_bottom, center_x, center_y, width_from_xmax of a floor; corner_radius; "
    "roughness; form and position tolerances; designation of a datum; other) and upper_limit "
    "when the value is a maximum rather than a nominal with deviations."
)

MATCHING_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": ["elements"],
    "properties": {
        "elements": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": [
                    "element_id",
                    "feature_type",
                    "strategy",
                    "face_ids",
                    "reason",
                    "rows",
                ],
                "properties": {
                    "element_id": {"type": "string"},
                    "feature_type": {"type": "string"},
                    "strategy": {"type": "string", "enum": [s.value for s in Strategy]},
                    "face_ids": {"type": "array", "items": {"type": "string"}},
                    "reason": {"type": "string"},
                    "rows": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "additionalProperties": False,
                            "required": ["requirement_id", "measure", "upper_limit"],
                            "properties": {
                                "requirement_id": {"type": "string"},
                                "measure": {"type": "string", "enum": [m.value for m in Measure]},
                                "upper_limit": {"type": "boolean"},
                            },
                        },
                    },
                },
            },
        }
    },
}


def matching_prompt(elements: tuple[Element, ...], shape: Shape) -> str:
    return json.dumps(
        {
            "part_box": _box(shape.box),
            "elements": [_element(e) for e in elements],
            "faces": _faces(shape),
        },
        ensure_ascii=False,
        separators=(",", ":"),
    )


def _element(element: Element) -> dict[str, object]:
    return {
        "element_id": element.element_id,
        "rows": [
            {
                "requirement_id": r.requirement_id,
                "feature_type": r.feature_type,
                "locator": r.locator,
                "x": r.x_mm,
                "y": r.y_mm,
                "z": r.z_mm,
                "parameter": r.parameter,
                "nominal": r.nominal,
                "note": r.note,
            }
            for r in element.requirements
        ],
    }


def _faces(shape: Shape) -> list[dict[str, object]]:
    faces: list[dict[str, object]] = []
    for plane in shape.planes:
        faces.append(
            {
                "id": plane.face_id,
                "type": "plane",
                "normal": plane.normal,
                "level": plane.level,
                "box": _box(plane.box),
                "neighbors": plane.neighbors,
            }
        )
    for cylinder in shape.cylinders:
        faces.append(
            {
                "id": cylinder.face_id,
                "type": "cylinder",
                "diameter": cylinder.diameter,
                "axis_point": cylinder.axis_point,
                "axis": cylinder.axis,
                "box": _box(cylinder.box),
                "neighbors": cylinder.neighbors,
            }
        )
    for surface in shape.surfaces:
        described: dict[str, object] = {
            "id": surface.face_id,
            "type": surface.kind,
            "box": _box(surface.box),
            "neighbors": surface.neighbors,
        }
        for key, value in (
            ("axis_point", surface.axis_point),
            ("axis", surface.axis),
            ("radius", surface.radius),
            ("minor_radius", surface.minor_radius),
            ("half_angle_deg", surface.half_angle_deg),
        ):
            if value is not None:
                described[key] = value
        faces.append(described)
    return faces


def _box(box: Box) -> dict[str, tuple[float, float, float]]:
    return {"low": box.low, "high": box.high}
