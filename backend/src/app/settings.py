from collections.abc import Mapping
from dataclasses import dataclass
from enum import StrEnum

from app.adapter.chat.openai_chat import DEFAULT_MODEL, OPENAI_URL
from app.adapter.decision.system_one import TYPESAFE_URL

DEFAULT_SPEECH_MODEL = "multilingual_v2_rnnt"
DEFAULT_SPEECH_MAX_BYTES = 10 * 1024 * 1024
DEFAULT_SPEECH_LANGUAGES = ("ru", "en")


class DecisionProvider(StrEnum):
    LEXICAL = "lexical"
    SYSTEM_ONE = "system_one"


class LanguageProvider(StrEnum):
    NONE = "none"
    CLAUDE = "claude"
    CODEX = "codex"


class ChatProvider(StrEnum):
    DEMO = "demo"
    OPENAI = "openai"


class ConfigError(Exception):
    pass


@dataclass(frozen=True, slots=True)
class Settings:
    decision_provider: DecisionProvider = DecisionProvider.LEXICAL
    decision_url: str = TYPESAFE_URL
    decision_api_key: str | None = None
    decision_timeout_s: float = 10.0
    language_provider: LanguageProvider = LanguageProvider.NONE
    chat_provider: ChatProvider = ChatProvider.DEMO
    chat_url: str = OPENAI_URL
    chat_api_key: str | None = None
    chat_model_name: str = DEFAULT_MODEL
    chat_timeout_s: float = 60.0
    speech_url: str | None = None
    speech_health_url: str | None = None
    speech_api_key: str | None = None
    speech_model: str = DEFAULT_SPEECH_MODEL
    speech_max_bytes: int = DEFAULT_SPEECH_MAX_BYTES
    speech_languages: tuple[str, ...] = DEFAULT_SPEECH_LANGUAGES


def load_settings(env: Mapping[str, str]) -> Settings:
    speech_url = env.get("SPEECH_URL") or None
    return Settings(
        decision_provider=_choice(
            env, "DECISION_MODEL", DecisionProvider, DecisionProvider.LEXICAL
        ),
        decision_url=env.get("DECISION_MODEL_URL") or TYPESAFE_URL,
        decision_api_key=env.get("DECISION_MODEL_API_KEY") or None,
        decision_timeout_s=_positive(env, "DECISION_MODEL_TIMEOUT_S", 10.0),
        language_provider=_choice(env, "LANGUAGE_MODEL", LanguageProvider, LanguageProvider.NONE),
        chat_provider=_choice(env, "CHAT_MODEL", ChatProvider, ChatProvider.DEMO),
        chat_url=env.get("CHAT_MODEL_URL") or OPENAI_URL,
        chat_api_key=env.get("CHAT_MODEL_API_KEY") or None,
        chat_model_name=env.get("CHAT_MODEL_NAME") or DEFAULT_MODEL,
        chat_timeout_s=_positive(env, "CHAT_MODEL_TIMEOUT_S", 60.0),
        speech_url=speech_url,
        speech_health_url=env.get("SPEECH_HEALTH_URL") or derived_health_url(speech_url),
        speech_api_key=env.get("SPEECH_API_KEY") or None,
        speech_model=env.get("SPEECH_MODEL") or DEFAULT_SPEECH_MODEL,
        speech_max_bytes=int(_positive(env, "SPEECH_MAX_BYTES", DEFAULT_SPEECH_MAX_BYTES)),
        speech_languages=_languages(env, "SPEECH_LANGUAGES", DEFAULT_SPEECH_LANGUAGES),
    )


def derived_health_url(speech_url: str | None) -> str | None:
    if not speech_url:
        return None
    root = speech_url.rstrip("/").removesuffix("/v1")
    return f"{root}/health"


def _choice[E: StrEnum](env: Mapping[str, str], name: str, kind: type[E], default: E) -> E:
    raw = env.get(name) or default.value
    try:
        return kind(raw)
    except ValueError:
        allowed = ", ".join(member.value for member in kind)
        raise ConfigError(f"{name}={raw!r} is not supported; use one of: {allowed}") from None


def _positive(env: Mapping[str, str], name: str, default: float) -> float:
    raw = env.get(name)
    if not raw:
        return default
    try:
        value = float(raw)
    except ValueError:
        raise ConfigError(f"{name}={raw!r} is not a number") from None
    if value <= 0:
        raise ConfigError(f"{name}={raw!r} must be positive")
    return value


def _languages(env: Mapping[str, str], name: str, default: tuple[str, ...]) -> tuple[str, ...]:
    raw = env.get(name)
    if not raw:
        return default
    codes = tuple(code.strip() for code in raw.split(",") if code.strip())
    if not codes:
        raise ConfigError(f"{name}={raw!r} lists no languages")
    return codes
