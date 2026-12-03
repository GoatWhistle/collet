import pytest

from app.adapter.chat.openai_chat import OPENAI_URL
from app.adapter.decision.system_one import TYPESAFE_URL
from app.settings import (
    ChatProvider,
    ConfigError,
    DecisionProvider,
    LanguageProvider,
    Settings,
    load_settings,
)


def test_empty_environment_selects_offline_providers() -> None:
    assert load_settings({}) == Settings()
    assert Settings().decision_provider is DecisionProvider.LEXICAL
    assert Settings().language_provider is LanguageProvider.NONE
    assert Settings().chat_provider is ChatProvider.DEMO
    assert Settings().speech_url is None


def test_environment_selects_paid_providers() -> None:
    settings = load_settings(
        {
            "DECISION_MODEL": "system_one",
            "DECISION_MODEL_URL": "http://laya:8000",
            "DECISION_MODEL_API_KEY": "secret",
            "DECISION_MODEL_TIMEOUT_S": "2.5",
            "LANGUAGE_MODEL": "codex",
        }
    )

    assert settings == Settings(
        decision_provider=DecisionProvider.SYSTEM_ONE,
        decision_url="http://laya:8000",
        decision_api_key="secret",
        decision_timeout_s=2.5,
        language_provider=LanguageProvider.CODEX,
    )


def test_environment_selects_chat_and_speech() -> None:
    settings = load_settings(
        {
            "CHAT_MODEL": "openai",
            "CHAT_MODEL_URL": "http://ollama:11434/v1",
            "CHAT_MODEL_API_KEY": "key",
            "CHAT_MODEL_NAME": "qwen3",
            "CHAT_MODEL_TIMEOUT_S": "30",
            "SPEECH_URL": "http://speech:8003/v1",
            "SPEECH_API_KEY": "speech-key",
            "SPEECH_MODEL": "whisper-1",
            "SPEECH_MAX_BYTES": "1024",
            "SPEECH_LANGUAGES": "ru, en, kk",
        }
    )

    assert settings == Settings(
        chat_provider=ChatProvider.OPENAI,
        chat_url="http://ollama:11434/v1",
        chat_api_key="key",
        chat_model_name="qwen3",
        chat_timeout_s=30.0,
        speech_url="http://speech:8003/v1",
        speech_health_url="http://speech:8003/health",
        speech_api_key="speech-key",
        speech_model="whisper-1",
        speech_max_bytes=1024,
        speech_languages=("ru", "en", "kk"),
    )


def test_explicit_speech_health_url_wins() -> None:
    settings = load_settings(
        {
            "SPEECH_URL": "https://api.openai.com/v1",
            "SPEECH_HEALTH_URL": "https://api.openai.com/v1/models",
        }
    )

    assert settings.speech_health_url == "https://api.openai.com/v1/models"


def test_blank_values_fall_back_to_defaults() -> None:
    settings = load_settings(
        {
            "DECISION_MODEL_URL": "",
            "DECISION_MODEL_API_KEY": "",
            "CHAT_MODEL_URL": "",
            "SPEECH_URL": "",
        }
    )

    assert settings.decision_url == TYPESAFE_URL
    assert settings.decision_api_key is None
    assert settings.chat_url == OPENAI_URL
    assert settings.speech_url is None
    assert settings.speech_health_url is None


@pytest.mark.parametrize(
    ("env", "message"),
    [
        ({"DECISION_MODEL": "jev"}, "DECISION_MODEL='jev' is not supported; use one of: lexical"),
        ({"LANGUAGE_MODEL": "gpt"}, "LANGUAGE_MODEL='gpt' is not supported; use one of: none"),
        ({"DECISION_MODEL_TIMEOUT_S": "soon"}, "DECISION_MODEL_TIMEOUT_S='soon' is not a number"),
        ({"DECISION_MODEL_TIMEOUT_S": "0"}, "DECISION_MODEL_TIMEOUT_S='0' must be positive"),
        ({"CHAT_MODEL": "gpt"}, "CHAT_MODEL='gpt' is not supported; use one of: demo, openai"),
        ({"SPEECH_MAX_BYTES": "-1"}, "SPEECH_MAX_BYTES='-1' must be positive"),
        ({"SPEECH_LANGUAGES": " , "}, "SPEECH_LANGUAGES=' , ' lists no languages"),
    ],
)
def test_invalid_value_names_the_variable(env: dict[str, str], message: str) -> None:
    with pytest.raises(ConfigError, match=message.replace("(", r"\(")):
        load_settings(env)
