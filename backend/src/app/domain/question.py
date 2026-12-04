from dataclasses import dataclass


@dataclass(frozen=True, slots=True, kw_only=True)
class Question:
    topic: str
    operation_id: str | None
    text: str
