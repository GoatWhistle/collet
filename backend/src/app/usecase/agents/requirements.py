from collections.abc import Mapping

from app.domain.reference import Norm
from app.domain.report import NormUse

GENERAL = "general"


class RequirementsAgent:
    def run(self, norms: tuple[Norm, ...], topics: Mapping[str, str]) -> tuple[NormUse, ...]:
        return tuple(
            NormUse(
                norm_id=norm.norm_id,
                section=norm.section,
                text=norm.text,
                applies_to=topics.get(norm.norm_id, GENERAL),
            )
            for norm in norms
        )
