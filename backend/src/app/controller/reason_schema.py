from typing import Any

from pydantic import BaseModel, model_validator


class ReasonSchema(BaseModel):
    code: str
    params: dict[str, str] = {}
    causes: list["ReasonSchema"] = []
    text: str = ""

    @model_validator(mode="before")
    @classmethod
    def from_stored(cls, value: Any) -> Any:
        if isinstance(value, str):
            return {"code": "legacy", "text": value}
        if isinstance(value, dict) and isinstance(value.get("params"), list):
            return {**value, "params": {str(k): str(v) for k, v in value["params"]}}
        return value
