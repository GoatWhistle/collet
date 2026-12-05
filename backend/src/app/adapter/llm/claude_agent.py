import asyncio
import tempfile
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path

from claude_agent_sdk import ClaudeAgentOptions, ClaudeSDKError, ResultMessage, query

from app.domain.errors import ModelFailure
from app.domain.inference import Completion, StructuredRequest, Tier, Usage

RETRY_PAUSES_S = (5.0, 15.0, 30.0)
TRANSIENT = ("limiting requests", "credential", "overloaded", "429", "529", "rate limit")
DEFAULT_MODELS = {Tier.FAST: "opus", Tier.SMART: "opus"}


@dataclass(frozen=True, slots=True)
class ProxyRoute:
    proxy: str | None = None
    ca_file: str | None = None
    token_file: str | None = None

    def env(self) -> dict[str, str]:
        values: dict[str, str] = {}
        if self.proxy:
            values["HTTPS_PROXY"] = self.proxy
        if self.ca_file:
            values["NODE_EXTRA_CA_CERTS"] = self.ca_file
        if self.token_file:
            try:
                token = Path(self.token_file).read_text(encoding="utf-8").strip()
            except OSError as exc:
                raise ModelFailure(f"Language model token is unreadable: {exc}") from exc
            values["CLAUDE_CODE_OAUTH_TOKEN"] = token
        return values


class ClaudeAgentModel:
    def __init__(
        self, models: Mapping[Tier, str] = DEFAULT_MODELS, route: ProxyRoute | None = None
    ) -> None:
        self._models = dict(models)
        self._route = route or ProxyRoute()

    def _options(self, request: StructuredRequest, cwd: str) -> ClaudeAgentOptions:
        return ClaudeAgentOptions(
            env=self._route.env(),
            model=self._models[request.tier],
            effort=request.effort.value if request.effort else None,
            system_prompt=request.system,
            setting_sources=[],
            tools=[],
            cwd=cwd,
            output_format={"type": "json_schema", "schema": request.schema},
        )

    async def complete(self, request: StructuredRequest) -> Completion:
        for pause in RETRY_PAUSES_S:
            try:
                return await self._attempt(request)
            except ModelFailure as error:
                if not any(mark in error.message for mark in TRANSIENT):
                    raise
                await asyncio.sleep(pause)
        return await self._attempt(request)

    async def _attempt(self, request: StructuredRequest) -> Completion:
        result: ResultMessage | None = None
        try:
            with tempfile.TemporaryDirectory(prefix="llm-agent-") as cwd:
                async for message in query(
                    prompt=request.prompt, options=self._options(request, cwd)
                ):
                    if isinstance(message, ResultMessage):
                        result = message
        except ClaudeSDKError as exc:
            raise ModelFailure(f"Language model failed: {exc}") from exc
        if result is None:
            raise ModelFailure("Language model failed: no ResultMessage")
        if result.is_error or not isinstance(result.structured_output, dict):
            raise ModelFailure(f"Language model failed: {result.errors or result.result}")
        usage = result.usage or {}
        return Completion(
            output=result.structured_output,
            usage=Usage(
                model=self._models[request.tier],
                duration_ms=result.duration_ms,
                input_tokens=usage.get("input_tokens"),
                output_tokens=usage.get("output_tokens"),
                cost_usd=result.total_cost_usd,
            ),
        )
