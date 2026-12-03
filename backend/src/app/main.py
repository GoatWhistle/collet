import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass

from fastapi import FastAPI

from app.adapter.chat.demo import DemoChatModel
from app.adapter.chat.openai_chat import OpenAIChatModel
from app.adapter.decision.lexical import LexicalDecisionModel
from app.adapter.decision.system_one import SystemOneModel
from app.adapter.log.stdlib import StdlibLogger
from app.adapter.speech.openai_transcriber import OpenAITranscriber
from app.controller.errors import ErrorHandlers
from app.controller.router import api_router_v1
from app.settings import (
    ChatProvider,
    ConfigError,
    DecisionProvider,
    LanguageProvider,
    Settings,
    load_settings,
)
from app.usecase.chat import StreamReply
from app.usecase.interface import (
    ChatModel,
    DecisionModel,
    LanguageModel,
    Logger,
    SpeechRecognizer,
)
from app.usecase.speech import SpeechPolicy, SpeechRecognition


@dataclass(frozen=True, slots=True)
class Providers:
    decision: DecisionModel
    language: LanguageModel | None
    logger: Logger
    chat: ChatModel
    speech: SpeechRecognizer | None

    async def aclose(self) -> None:
        await self.decision.aclose()
        await self.chat.aclose()
        if self.speech is not None:
            await self.speech.aclose()


def build_decision_model(settings: Settings) -> DecisionModel:
    match settings.decision_provider:
        case DecisionProvider.LEXICAL:
            return LexicalDecisionModel()
        case DecisionProvider.SYSTEM_ONE:
            return SystemOneModel(
                base_url=settings.decision_url,
                api_key=settings.decision_api_key,
                timeout_s=settings.decision_timeout_s,
            )


def build_chat_model(settings: Settings) -> ChatModel:
    match settings.chat_provider:
        case ChatProvider.DEMO:
            return DemoChatModel()
        case ChatProvider.OPENAI:
            return OpenAIChatModel(
                base_url=settings.chat_url,
                api_key=settings.chat_api_key,
                model=settings.chat_model_name,
                timeout_s=settings.chat_timeout_s,
            )


def build_speech_recognizer(settings: Settings) -> SpeechRecognizer | None:
    if not settings.speech_url:
        return None
    return OpenAITranscriber(
        base_url=settings.speech_url,
        model=settings.speech_model,
        api_key=settings.speech_api_key,
        health_url=settings.speech_health_url,
    )


def build_speech_recognition(settings: Settings, providers: Providers) -> SpeechRecognition:
    policy = SpeechPolicy(
        model=settings.speech_model,
        languages=settings.speech_languages,
        max_bytes=settings.speech_max_bytes,
    )
    return SpeechRecognition(providers.speech, policy)


def build_language_model(settings: Settings) -> LanguageModel | None:
    match settings.language_provider:
        case LanguageProvider.NONE:
            return None
        case LanguageProvider.CLAUDE:
            try:
                from app.adapter.llm.claude_agent import ClaudeAgentModel
            except ModuleNotFoundError as exc:
                raise _missing_llm_group(settings, exc) from exc
            return ClaudeAgentModel()
        case LanguageProvider.CODEX:
            try:
                from app.adapter.llm.codex_agent import CodexAgentModel
            except ModuleNotFoundError as exc:
                raise _missing_llm_group(settings, exc) from exc
            return CodexAgentModel()


def _missing_llm_group(settings: Settings, exc: ModuleNotFoundError) -> ConfigError:
    return ConfigError(
        f"LANGUAGE_MODEL={settings.language_provider.value} needs package {exc.name!r}; "
        "install the llm dependency group (uv sync --group llm) or build the image with LLM=true"
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or load_settings(os.environ)
    language = build_language_model(config)
    logger = StdlibLogger("app")

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        providers = Providers(
            decision=build_decision_model(config),
            language=language,
            logger=logger,
            chat=build_chat_model(config),
            speech=build_speech_recognizer(config),
        )
        app.state.providers = providers
        app.state.stream_reply = StreamReply(providers.chat, logger)
        app.state.speech_recognition = build_speech_recognition(config, providers)
        try:
            yield
        finally:
            await providers.aclose()

    app = FastAPI(title="app", lifespan=lifespan)
    ErrorHandlers(logger).register(app)
    app.include_router(api_router_v1)
    return app
