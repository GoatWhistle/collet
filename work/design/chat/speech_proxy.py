import json
import os
import urllib.error
import urllib.request
import uuid
import wave
from io import BytesIO

DICTATION_LANGUAGES = ("ru", "uz", "kk", "ky")
MAX_AUDIO_BYTES = 8 * 1024 * 1024
MAX_TEXT_CHARS = 2_000
TIMEOUT_S = 30


class SpeechProxy:
    def __init__(self, base_url: str | None, model: str | None = None) -> None:
        self.base = base_url.rstrip("/") if base_url else None
        self.model = model or os.environ.get("SPEECH_MODEL") or "multilingual_v2_rnnt"

    def _call(self, path: str, body: bytes | None = None, kind: str | None = None) -> tuple[int, bytes, str]:
        if not self.base:
            return 503, b"", ""
        request = urllib.request.Request(self.base + path, data=body, method="POST" if body is not None else "GET")
        if kind:
            request.add_header("Content-Type", kind)
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT_S) as response:
                return response.status, response.read(), response.headers.get("Content-Type", "")
        except urllib.error.HTTPError as error:
            return error.code, error.read(), error.headers.get("Content-Type", "")
        except (urllib.error.URLError, TimeoutError, OSError):
            return 503, b"", ""

    def _root(self) -> str | None:
        return self.base.rsplit("/v1", 1)[0] if self.base else None

    def status(self) -> dict[str, object]:
        health = b""
        root = self._root()
        if root:
            try:
                with urllib.request.urlopen(root + "/health", timeout=3) as response:
                    health = response.read()
            except urllib.error.HTTPError as error:
                health = error.read()
            except (urllib.error.URLError, TimeoutError, OSError):
                pass
        state = _json(health) if health else {}
        recognition = isinstance(state, dict) and state.get("recognition") == "ready"
        voices: list[str] = []
        if isinstance(state, dict) and state.get("synthesis") == "ready":
            status, body, _ = self._call("/audio/voices")
            listed = _json(body).get("voices", []) if status == 200 and isinstance(_json(body), dict) else []
            voices = sorted({item["language"] for item in listed if isinstance(item, dict) and isinstance(item.get("language"), str)})
        return {"available": recognition, "languages": list(DICTATION_LANGUAGES) if recognition else [], "voices": voices}

    def transcribe(self, audio: bytes, language: str) -> tuple[int, dict[str, object]]:
        if language not in DICTATION_LANGUAGES:
            return 422, _error("invalid_audio", f"Language {language} is not supported")
        if len(audio) > MAX_AUDIO_BYTES:
            return 413, _error("audio_too_large", "Audio is larger than 8 MB")
        try:
            with wave.open(BytesIO(audio)) as clip:
                duration_ms = round(clip.getnframes() / clip.getframerate() * 1000)
        except (wave.Error, EOFError, ZeroDivisionError):
            return 422, _error("invalid_audio", "Body is not a WAV file")
        boundary = uuid.uuid4().hex
        fields = {"model": self.model, "language": language, "temperature": "0", "response_format": "json"}
        parts = [f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode() for name, value in fields.items()]
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="speech.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode() + audio + b"\r\n")
        parts.append(f"--{boundary}--\r\n".encode())
        status, body, _ = self._call("/audio/transcriptions", b"".join(parts), f"multipart/form-data; boundary={boundary}")
        answer = _json(body)
        if status == 200 and isinstance(answer, dict) and isinstance(answer.get("text"), str):
            return 200, {"text": answer["text"].strip(), "duration_ms": duration_ms}
        if status in (400, 422):
            return 422, _error("invalid_audio", _detail(answer))
        return 503, _error("speech_unavailable", _detail(answer))

    def synthesize(self, text: str, language: str) -> tuple[int, bytes | dict[str, object]]:
        spoken = text.strip()
        if not spoken or len(spoken) > MAX_TEXT_CHARS:
            return 422, _error("invalid_speech_text", f"Text must have 1 to {MAX_TEXT_CHARS} characters")
        payload = json.dumps({"input": spoken, "language": language}).encode()
        status, body, _ = self._call("/audio/speech", payload, "application/json")
        if status == 200 and body.startswith(b"RIFF"):
            return 200, body
        if status in (400, 422):
            return 422, _error("voice_unavailable", _detail(_json(body)))
        return 503, _error("synthesis_unavailable", _detail(_json(body)))


def _json(body: bytes) -> object:
    try:
        return json.loads(body)
    except ValueError:
        return None


def _detail(answer: object) -> str:
    if isinstance(answer, dict):
        error = answer.get("error") or answer.get("detail")
        if isinstance(error, dict):
            return str(error.get("message", error))[:300]
        if error:
            return str(error)[:300]
    return "Speech service did not answer"


def _error(code: str, message: str) -> dict[str, object]:
    return {"code": code, "message": message}
