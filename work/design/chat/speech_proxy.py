import json
import os
import re
import struct
import urllib.error
import urllib.request
import uuid
from collections.abc import Iterator

DICTATION_LANGUAGES = ("ru", "uz", "kk", "ky")
SAMPLE_RATE = 16_000
SAMPLE_BYTES = 2
MIN_AUDIO_MS = 200
MAX_AUDIO_MS = 65_000
MAX_AUDIO_BYTES = 44 + SAMPLE_RATE * SAMPLE_BYTES * MAX_AUDIO_MS // 1000
MAX_TEXT_CHARS = 2_000
MAX_NOISE_CHARS = 60
NOISE_PHRASES = ("продолжение следует", "субтитры", "редактор субтитров", "корректор", "спасибо за просмотр", "подписывайтесь", "ставьте лайк")
TIMEOUT_S = 30


class InvalidAudio(ValueError):
    pass


class AudioTooLarge(ValueError):
    pass


def _chunks(data: bytes) -> Iterator[tuple[bytes, bytes]]:
    position = 12
    while position + 8 <= len(data):
        name = data[position : position + 4]
        size = struct.unpack_from("<I", data, position + 4)[0]
        body = position + 8
        yield name, data[body : min(body + size, len(data))]
        position = body + size + (size & 1)


def wav_duration_ms(data: bytes) -> int:
    if len(data) > MAX_AUDIO_BYTES:
        raise AudioTooLarge()
    if len(data) < 12 or data[:4] != b"RIFF" or data[8:12] != b"WAVE":
        raise InvalidAudio("Audio is not a RIFF/WAVE file")
    chunks = dict(_chunks(data))
    fmt, samples = chunks.get(b"fmt "), chunks.get(b"data")
    if fmt is None or len(fmt) < 16 or samples is None:
        raise InvalidAudio("WAV has no format or data chunk")
    encoding, channels, rate, _, _, bits = struct.unpack_from("<HHIIHH", fmt)
    if (encoding, channels, rate, bits) != (1, 1, SAMPLE_RATE, SAMPLE_BYTES * 8):
        raise InvalidAudio("Expected 16-bit PCM mono at 16 kHz")
    duration_ms = len(samples) * 1000 // (SAMPLE_RATE * SAMPLE_BYTES)
    if duration_ms > MAX_AUDIO_MS:
        raise AudioTooLarge()
    if duration_ms < MIN_AUDIO_MS:
        raise InvalidAudio("Audio is too short to hold speech")
    return duration_ms


def is_noise(text: str) -> bool:
    if not re.search(r"\w", text):
        return True
    stripped = text.strip()
    if len(stripped) >= MAX_NOISE_CHARS:
        return False
    words = re.sub(r"[^\w\s]", " ", stripped.lower().replace("ё", "е"))
    return any(phrase in re.sub(r"\s+", " ", words) for phrase in NOISE_PHRASES)


def _json(body: bytes) -> object:
    try:
        return json.loads(body)
    except ValueError:
        return None


def _error(code: str, message: str) -> dict[str, object]:
    return {"code": code, "message": message}


class SpeechProxy:
    def __init__(self, base_url: str | None, model: str | None = None) -> None:
        base = base_url.rstrip("/") if base_url else None
        self.base = base if not base or base.endswith("/v1") else base + "/v1"
        self.model = model or os.environ.get("SPEECH_MODEL") or "multilingual_v2_rnnt"

    def _call(self, path: str, body: bytes | None = None, kind: str | None = None, timeout: float = TIMEOUT_S) -> tuple[int, bytes]:
        if not self.base:
            return 503, b""
        request = urllib.request.Request(self.base + path, data=body, method="POST" if body is not None else "GET")
        if kind:
            request.add_header("Content-Type", kind)
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return response.status, response.read()
        except urllib.error.HTTPError as error:
            return error.code, error.read()
        except (urllib.error.URLError, TimeoutError, OSError):
            return 503, b""

    def status(self) -> dict[str, object]:
        health = b""
        if self.base:
            try:
                with urllib.request.urlopen(self.base.removesuffix("/v1") + "/health", timeout=3) as response:
                    health = response.read()
            except urllib.error.HTTPError as error:
                health = error.read()
            except (urllib.error.URLError, TimeoutError, OSError):
                pass
        state = _json(health)
        state = state if isinstance(state, dict) else {}
        recognition = state.get("recognition") == "ready"
        voices: list[str] = []
        if state.get("synthesis") == "ready":
            code, body = self._call("/audio/voices", timeout=3)
            listed = _json(body)
            items = listed.get("voices", []) if code == 200 and isinstance(listed, dict) else []
            voices = sorted({item["language"] for item in items if isinstance(item, dict) and isinstance(item.get("language"), str)})
        return {"available": recognition, "languages": list(DICTATION_LANGUAGES) if recognition else [], "voices": voices}

    def transcribe(self, audio: bytes, language: str | None) -> tuple[int, dict[str, object]]:
        if language not in DICTATION_LANGUAGES:
            return 422, _error("invalid_audio", "Query parameter language must be one of ru, uz, kk, ky")
        try:
            duration_ms = wav_duration_ms(audio)
        except AudioTooLarge:
            return 413, _error("audio_too_large", "Audio is longer than 65 s")
        except InvalidAudio as error:
            return 422, _error("invalid_audio", str(error) or "Invalid audio")
        boundary = uuid.uuid4().hex
        fields = {"model": self.model, "language": language, "temperature": "0", "response_format": "json"}
        parts = [f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode() for name, value in fields.items()]
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="speech.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode() + audio + b"\r\n")
        parts.append(f"--{boundary}--\r\n".encode())
        code, body = self._call("/audio/transcriptions", b"".join(parts), f"multipart/form-data; boundary={boundary}")
        answer = _json(body)
        text = answer.get("text") if code == 200 and isinstance(answer, dict) else None
        if not isinstance(text, str):
            return 503, _error("speech_unavailable", f"Speech recognition answered HTTP {code}")
        text = text.strip()
        return 200, {"text": "" if is_noise(text) else text, "duration_ms": duration_ms}

    def synthesize(self, text: object, language: object) -> tuple[int, bytes | dict[str, object]]:
        if not isinstance(text, str) or not isinstance(language, str):
            return 422, _error("invalid_speech_text", "Expected text and language strings")
        spoken = text.strip()
        if not spoken or len(spoken) > MAX_TEXT_CHARS:
            return 422, _error("invalid_speech_text", f"Text must have 1 to {MAX_TEXT_CHARS} characters")
        payload = json.dumps({"input": spoken, "language": language}).encode()
        code, body = self._call("/audio/speech", payload, "application/json")
        if code == 200 and body.startswith(b"RIFF"):
            return 200, body
        if code == 400 or (code == 422 and b"voice" in body.lower()):
            return 422, _error("voice_unavailable", f"No voice for language {language}")
        return 503, _error("synthesis_unavailable", f"Speech synthesis answered HTTP {code}")
