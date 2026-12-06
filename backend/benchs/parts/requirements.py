import csv
from pathlib import Path

from benchs.parts.features import feature_rows
from benchs.parts.rows import bases
from benchs.parts.spec import PartSpec

HEADER = (
    "requirement_id",
    "part_id",
    "element_id",
    "feature_type",
    "locator",
    "x_mm",
    "y_mm",
    "z_mm",
    "parameter",
    "nominal_or_limit",
    "lower_deviation",
    "upper_deviation",
    "unit",
    "reference_bases",
    "measurement_id",
    "note",
)


def write_requirements(spec: PartSpec, path: Path) -> int:
    rows = [*bases(spec), *feature_rows(spec)]
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(HEADER)
        for index, row in enumerate(rows, start=1):
            writer.writerow((f"RQ-{index:02d}", spec.part_id, *row))
    return len(rows)
