from collections.abc import Mapping
from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path

DEFAULT_DATABASE_URL = "postgresql://app:app@localhost:5432/app"
DEFAULT_DATA_DIR = str(Path(__file__).resolve().parents[3] / "data")
DEFAULT_DEEPSEEK_URL = "https://api-ai.mai.ru/v1"
DEFAULT_DEEPSEEK_MODEL = "DeepSeek-V4-Flash"


class LanguageProvider(StrEnum):
    NONE = "none"
    CLAUDE = "claude"
    CODEX = "codex"
    DEEPSEEK = "deepseek"


class ConfigError(Exception):
    pass


@dataclass(frozen=True, slots=True)
class Settings:
    database_url: str = DEFAULT_DATABASE_URL
    data_dir: str = DEFAULT_DATA_DIR
    document_font: str | None = None
    language_provider: LanguageProvider = LanguageProvider.NONE
    language_model_name: str | None = None
    deepseek_api_key: str | None = None
    deepseek_url: str = DEFAULT_DEEPSEEK_URL
    deepseek_model: str = DEFAULT_DEEPSEEK_MODEL
    deepseek_ca_file: str | None = None
    claude_proxy: str | None = None
    claude_ca_file: str | None = None
    claude_token_file: str | None = None


def load_settings(env: Mapping[str, str]) -> Settings:
    return Settings(
        database_url=env.get("DATABASE_URL") or DEFAULT_DATABASE_URL,
        data_dir=env.get("DATA_DIR") or DEFAULT_DATA_DIR,
        document_font=env.get("DOCUMENT_FONT") or None,
        language_provider=_choice(env, "LANGUAGE_MODEL", LanguageProvider, LanguageProvider.NONE),
        language_model_name=env.get("LANGUAGE_MODEL_NAME") or None,
        deepseek_api_key=env.get("DEEPSEEK_API_KEY") or None,
        deepseek_url=env.get("DEEPSEEK_URL") or DEFAULT_DEEPSEEK_URL,
        deepseek_model=env.get("DEEPSEEK_MODEL") or DEFAULT_DEEPSEEK_MODEL,
        deepseek_ca_file=env.get("DEEPSEEK_CA_FILE") or None,
        claude_proxy=env.get("CLAUDE_PROXY") or None,
        claude_ca_file=env.get("CLAUDE_CA_FILE") or None,
        claude_token_file=env.get("CLAUDE_TOKEN_FILE") or None,
    )


def _choice[E: StrEnum](env: Mapping[str, str], name: str, kind: type[E], default: E) -> E:
    raw = env.get(name) or default.value
    try:
        return kind(raw)
    except ValueError:
        allowed = ", ".join(member.value for member in kind)
        raise ConfigError(f"{name}={raw!r} is not supported; use one of: {allowed}") from None
