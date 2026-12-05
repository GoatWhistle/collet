from dataclasses import dataclass


@dataclass(frozen=True, slots=True, kw_only=True)
class Reason:
    code: str
    params: tuple[tuple[str, str], ...] = ()
    causes: tuple["Reason", ...] = ()
    text: str = ""

    def __str__(self) -> str:
        return self.text or self.code

    def param(self, name: str) -> str | None:
        return next((v for k, v in self.params if k == name), None)


def because(code: str, *causes: Reason, text: str | None = None, **params: object) -> Reason:
    values = tuple((name, _value(value)) for name, value in params.items())
    return Reason(code=code, params=values, causes=causes, text=text or code)


def _value(value: object) -> str:
    return f"{value:g}" if isinstance(value, float) else str(value)
