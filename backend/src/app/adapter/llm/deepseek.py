import json
import ssl
import time

import httpx

from app.domain.errors import ModelFailure
from app.domain.inference import Completion, StructuredRequest, Usage

ERROR_BODY_LIMIT = 300


class DeepSeekModel:
    def __init__(
        self, api_key: str, model: str, base_url: str, ca_file: str | None, timeout_s: float = 90.0
    ) -> None:
        self._model = model
        self._base_url = base_url.rstrip("/")
        self._headers = {"Authorization": f"Bearer {api_key}"}
        self._timeout_s = timeout_s
        self._trust = trust(ca_file)

    async def complete(self, request: StructuredRequest) -> Completion:
        schema = json.dumps(request.schema, ensure_ascii=False)
        body = {
            "model": self._model,
            "temperature": 0,
            "response_format": {"type": "json_object"},
            "messages": [
                {
                    "role": "system",
                    "content": f"{request.system}\n\nAnswer with one JSON object of schema: {schema}",
                },
                {"role": "user", "content": request.prompt},
            ],
        }
        started = time.perf_counter()
        try:
            async with httpx.AsyncClient(
                headers=self._headers, timeout=self._timeout_s, verify=self._trust
            ) as client:
                response = await client.post(f"{self._base_url}/chat/completions", json=body)
        except httpx.HTTPError as exc:
            raise ModelFailure(f"Language model request failed: {type(exc).__name__}") from exc
        if response.status_code != httpx.codes.OK:
            detail = response.text[:ERROR_BODY_LIMIT]
            raise ModelFailure(f"Language model answered HTTP {response.status_code}: {detail}")
        try:
            payload = response.json()
            output = json.loads(payload["choices"][0]["message"]["content"])
        except (ValueError, KeyError, IndexError, TypeError) as exc:
            raise ModelFailure("Language model answer is not the requested JSON") from exc
        if not isinstance(output, dict):
            raise ModelFailure("Language model answer is not a JSON object")
        usage = payload.get("usage") or {}
        return Completion(
            output=output,
            usage=Usage(
                model=self._model,
                duration_ms=int((time.perf_counter() - started) * 1000),
                input_tokens=usage.get("prompt_tokens"),
                output_tokens=usage.get("completion_tokens"),
            ),
        )


def trust(ca_file: str | None) -> ssl.SSLContext:
    context = ssl.create_default_context()
    if ca_file is not None:
        context.load_verify_locations(cafile=ca_file)
    return context
