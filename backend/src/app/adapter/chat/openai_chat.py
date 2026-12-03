import json
from collections.abc import AsyncIterator
from typing import Any

import httpx

from app.domain.chat import Conversation, ReplyEvent, TextDelta
from app.domain.errors import ModelFailure

OPENAI_URL = "https://api.openai.com/v1"
DEFAULT_MODEL = "gpt-4o-mini"
ENDPOINT = "/chat/completions"
ERROR_BODY_LIMIT = 300
DONE = "[DONE]"


class OpenAIChatModel:
    def __init__(
        self,
        base_url: str = OPENAI_URL,
        api_key: str | None = None,
        model: str = DEFAULT_MODEL,
        timeout_s: float = 60.0,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._model = model
        headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
        self._client = httpx.AsyncClient(
            base_url=base_url, headers=headers, timeout=timeout_s, transport=transport
        )

    @property
    def name(self) -> str:
        return self._model

    async def stream(self, conversation: Conversation) -> AsyncIterator[ReplyEvent]:
        try:
            async with self._client.stream("POST", ENDPOINT, json=self._body(conversation)) as r:
                if r.is_error:
                    body = (await r.aread()).decode(errors="replace")
                    raise ModelFailure(
                        f"Chat model failed: HTTP {r.status_code} {body[:ERROR_BODY_LIMIT]}"
                    )
                async for line in r.aiter_lines():
                    data = _data(line)
                    if data is None:
                        continue
                    if data == DONE:
                        return
                    text = _delta_text(data)
                    if text:
                        yield TextDelta(text)
        except httpx.HTTPError as exc:
            raise ModelFailure(f"Chat model failed: {exc!r}") from exc

    async def aclose(self) -> None:
        await self._client.aclose()

    def _body(self, conversation: Conversation) -> dict[str, Any]:
        messages = (
            [{"role": "system", "content": conversation.system}] if conversation.system else []
        )
        messages.extend({"role": t.role.value, "content": t.content} for t in conversation.turns)
        return {"model": self._model, "messages": messages, "stream": True}


def _data(line: str) -> str | None:
    if not line.startswith("data:"):
        return None
    return line.removeprefix("data:").strip()


def _delta_text(data: str) -> str | None:
    try:
        chunk = json.loads(data)
    except ValueError as exc:
        raise ModelFailure(f"Chat model failed: malformed chunk {data[:ERROR_BODY_LIMIT]}") from exc
    if not isinstance(chunk, dict):
        raise ModelFailure("Chat model failed: chunk is not an object")
    if "error" in chunk:
        raise ModelFailure(f"Chat model failed: {str(chunk['error'])[:ERROR_BODY_LIMIT]}")
    choices = chunk.get("choices")
    if not isinstance(choices, list):
        raise ModelFailure("Chat model failed: chunk has no choices")
    if not choices:
        return None
    first = choices[0]
    delta = first.get("delta") if isinstance(first, dict) else None
    if not isinstance(delta, dict):
        raise ModelFailure("Chat model failed: choice has no delta")
    content = delta.get("content")
    if content is not None and not isinstance(content, str):
        raise ModelFailure("Chat model failed: delta content is not text")
    return content
