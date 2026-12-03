import cmath
import re

NUMBER = re.compile(r"-?\d+(?:[.,]\d+)?")
PERCENT = re.compile(r"(\d+(?:[.,]\d+)?)\s*%")
DEFAULT_COEFFICIENTS = (1.0, -3.0, 2.0)


def numbers_in(text: str) -> list[float]:
    return [float(raw.replace(",", ".")) for raw in NUMBER.findall(text)]


def percent_in(text: str) -> float | None:
    match = PERCENT.search(text)
    return float(match.group(1).replace(",", ".")) if match else None


def without_percents(text: str) -> str:
    return PERCENT.sub(" ", text)


def number(value: float) -> str:
    rounded = round(value, 4)
    return format(0.0 if rounded == 0 else rounded, "g")


def coefficients(text: str) -> tuple[float, float, float]:
    found = numbers_in(text)
    if len(found) >= 3 and found[0] != 0:
        return found[0], found[1], found[2]
    return DEFAULT_COEFFICIENTS


def quadratic_roots(a: float, b: float, c: float) -> list[str]:
    discriminant = b * b - 4 * a * c
    if discriminant == 0:
        return [number(-b / (2 * a))]
    if discriminant > 0:
        root = discriminant**0.5
        return [number((-b + root) / (2 * a)), number((-b - root) / (2 * a))]
    root = cmath.sqrt(discriminant)
    real, imaginary = -b / (2 * a), abs(root.imag / (2 * a))
    return [f"{number(real)} {sign} {number(imaginary)}i" for sign in ("+", "-")]


def equation(a: float, b: float, c: float) -> str:
    return f"{number(a)}x^2 {_signed(b)}x {_signed(c)} = 0"


def _signed(value: float) -> str:
    return f"- {number(-value)}" if value < 0 else f"+ {number(value)}"


def growth(principal: float, rate: float, steps: int) -> list[tuple[int, float, float]]:
    share = rate / 100
    return [
        (step, round(principal * (1 + share) ** step, 2), round(principal * (1 + share * step), 2))
        for step in range(steps + 1)
    ]


def growth_inputs(text: str) -> tuple[float, float, int]:
    rate = percent_in(text)
    rest = [value for value in numbers_in(without_percents(text)) if value > 0]
    principal = rest[0] if rest else 100.0
    steps = int(rest[1]) if len(rest) > 1 else 10
    valid_rate = rate if rate is not None and 0 < rate <= 100 else 10.0
    return principal, valid_rate, min(max(steps, 1), 30)
