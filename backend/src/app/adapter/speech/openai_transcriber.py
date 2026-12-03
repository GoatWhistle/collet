import mimetypes
from http import HTTPStatus

import httpx

from app.domain.errors import InvalidAudio, SpeechUnavailable
from app.domain.speech import Transcript

ENDPOINT = "/audio/transcriptions"
ERROR_BODY_LIMIT = 300
UPSTREAM_REFUSALS = frozenset(
    {
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.TOO_MANY_REQUESTS,
    }
)


class OpenAITranscriber:
    def __init__(
        self,
        base_url: str,
        model: str,
        api_key: str | None = None,
        health_url: str | None = None,
        timeout_s: float = 60.0,
        health_timeout_s: float = 2.0,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._model = model
        self._health_url = health_url
        self._health_timeout_s = health_timeout_s
        headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
        self._client = httpx.AsyncClient(
            base_url=base_url, headers=headers, timeout=timeout_s, transport=transport
        )

    async def transcribe(self, audio: bytes, filename: str, language: str) -> Transcript:
        content_type = mimetypes.guess_type(filename)[0] or "application/octet-stream"
        try:
            response = await self._client.post(
                ENDPOINT,
                data={"model": self._model, "language": language},
                files={"file": (filename, audio, content_type)},
            )
        except httpx.HTTPError as exc:
            raise SpeechUnavailable(f"Speech service failed: {exc!r}") from exc
        detail = f"HTTP {response.status_code} {response.text[:ERROR_BODY_LIMIT]}"
        if response.status_code in UPSTREAM_REFUSALS or response.is_server_error:
            raise SpeechUnavailable(f"Speech service failed: {detail}")
        if response.is_error:
            raise InvalidAudio(f"Speech service rejected audio: HTTP {response.status_code}")
        try:
            payload = response.json()
        except ValueError as exc:
            raise SpeechUnavailable("Speech service returned malformed JSON") from exc
        text = payload.get("text") if isinstance(payload, dict) else None
        if not isinstance(text, str):
            raise SpeechUnavailable("Speech service response has no text")
        return Transcript(text.strip())

    async def available(self) -> bool:
        if not self._health_url:
            return False
        try:
            response = await self._client.get(self._health_url, timeout=self._health_timeout_s)
        except (httpx.HTTPError, httpx.InvalidURL, ValueError):
            return False
        return response.status_code == HTTPStatus.OK

    async def aclose(self) -> None:
        await self._client.aclose()
