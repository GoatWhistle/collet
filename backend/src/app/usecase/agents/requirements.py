from app.domain.reference import Norm
from app.domain.report import NormUse

USAGE = {
    "N01": "route_card",
    "N02": "route_card",
    "N03": "operation_card",
    "N04": "control_card",
    "N05": "sketch_card",
    "N06": "setup_and_bases",
    "N07": "failure_labels",
    "U01": "geometry_matching",
    "U02": "limits_and_tolerances",
    "U03": "machine_choice",
    "U04": "operation_numbering",
    "U05": "scope_limits",
    "U06": "file_format",
    "U07": "failure_features",
    "U08": "failure_labels",
    "U09": "train_test_split",
    "U10": "forecast_scope",
}


class RequirementsAgent:
    name = "requirements"

    def run(self, norms: tuple[Norm, ...]) -> tuple[NormUse, ...]:
        return tuple(
            NormUse(
                norm_id=norm.norm_id,
                section=norm.section,
                text=norm.text,
                applies_to=USAGE.get(norm.norm_id, "general"),
            )
            for norm in norms
        )
