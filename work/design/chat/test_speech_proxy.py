import struct
import unittest

from speech_proxy import SpeechProxy, is_noise, wav_duration_ms


def wav(seconds: float, rate: int = 16_000, channels: int = 1, bits: int = 16) -> bytes:
    samples = b"\0" * int(seconds * rate) * channels * (bits // 8)
    fmt = struct.pack("<HHIIHH", 1, channels, rate, rate * channels * bits // 8, channels * bits // 8, bits)
    body = b"WAVE" + b"fmt " + struct.pack("<I", len(fmt)) + fmt + b"data" + struct.pack("<I", len(samples)) + samples
    return b"RIFF" + struct.pack("<I", len(body)) + body


class Upstream(SpeechProxy):
    def __init__(self, answers: dict[str, tuple[int, bytes]]) -> None:
        super().__init__("http://speech.test/v1")
        self.answers = answers

    def _call(self, path, body=None, kind=None, timeout=30):
        return self.answers.get(path, (503, b""))


class SpeechProxyTest(unittest.TestCase):
    def test_wav_rules_follow_the_backend_contract(self) -> None:
        self.assertEqual(wav_duration_ms(wav(1.5)), 1500)
        for bad in (wav(1, rate=22_050), wav(1, channels=2), wav(0.1), b"not a wav"):
            with self.assertRaises(ValueError):
                wav_duration_ms(bad)

    def test_noise_transcripts_become_empty(self) -> None:
        self.assertTrue(is_noise("..."))
        self.assertTrue(is_noise("Продолжение следует"))
        self.assertFalse(is_noise("Покажи результаты каждого запуска"))
        proxy = Upstream({"/audio/transcriptions": (200, '{"text": "Субтитры сделал редактор"}'.encode())})
        self.assertEqual(proxy.transcribe(wav(1), "ru"), (200, {"text": "", "duration_ms": 1000}))

    def test_upstream_failures_are_unavailable_not_bad_audio(self) -> None:
        proxy = Upstream({"/audio/transcriptions": (400, b'{"error": "Loaded model is other"}')})
        status, answer = proxy.transcribe(wav(1), "ru")
        self.assertEqual((status, answer["code"]), (503, "speech_unavailable"))
        self.assertEqual(proxy.transcribe(wav(1), None)[0], 422)
        self.assertEqual(proxy.transcribe(wav(70), "ru")[0], 413)

    def test_synthesis_validates_and_maps_errors(self) -> None:
        proxy = Upstream({"/audio/speech": (200, b"RIFF....")})
        self.assertEqual(proxy.synthesize("Привет", "ru"), (200, b"RIFF...."))
        self.assertEqual(proxy.synthesize(None, "ru")[0], 422)
        self.assertEqual(proxy.synthesize("", "ru")[0], 422)
        missing = Upstream({"/audio/speech": (400, b'{"error": "No voice for language xx"}')})
        self.assertEqual(missing.synthesize("Привет", "xx")[1]["code"], "voice_unavailable")
        down = Upstream({})
        self.assertEqual(down.synthesize("Привет", "ru")[1]["code"], "synthesis_unavailable")

    def test_base_url_gains_version_prefix(self) -> None:
        self.assertEqual(SpeechProxy("http://127.0.0.1:8003").base, "http://127.0.0.1:8003/v1")
        self.assertIsNone(SpeechProxy("").base)


if __name__ == "__main__":
    unittest.main()
