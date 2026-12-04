import time
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field

from app.domain.report import AgentStep


@dataclass(slots=True)
class StepLog:
    steps: list[AgentStep] = field(default_factory=list)

    def timed[**P, R](
        self, call: Callable[P, R], *args: P.args, **kwargs: P.kwargs
    ) -> tuple[R, int]:
        started = time.perf_counter()
        result = call(*args, **kwargs)
        return result, int((time.perf_counter() - started) * 1000)

    def add(
        self,
        agent: str,
        duration_ms: int,
        metrics: Mapping[str, object],
        consumed: tuple[str, ...],
        handoff: tuple[str, ...],
        iteration: int = 1,
    ) -> None:
        self.steps.append(
            AgentStep(
                agent=agent,
                iteration=iteration,
                duration_ms=duration_ms,
                metrics=tuple((k, str(v)) for k, v in metrics.items()),
                consumed=consumed,
                handoff=handoff,
            )
        )
