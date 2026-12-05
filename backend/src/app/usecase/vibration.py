import asyncio

from app.domain.vibration import VelocityAnalysis
from app.usecase.interface import VelocityAnalyzer, VibrationRecordings


class VibrationAnalysis:
    def __init__(self, recordings: VibrationRecordings, analyzer: VelocityAnalyzer) -> None:
        self._recordings = recordings
        self._analyzer = analyzer
        self._cache: dict[tuple[str, str | None], VelocityAnalysis] = {}
        self._lock = asyncio.Lock()

    def names(self) -> tuple[str, ...]:
        return self._recordings.names()

    async def stored(self, name: str, norm: str | None = None) -> VelocityAnalysis:
        key = (name, norm if norm != name else None)
        async with self._lock:
            cached = self._cache.get(key)
            if cached is None:
                cached = await self._analyzer.analyze(
                    name, self._recordings.read(name), self._norm(key[1])
                )
                self._cache[key] = cached
            return cached

    async def uploaded(self, name: str, data: bytes, norm: str | None = None) -> VelocityAnalysis:
        return await self._analyzer.analyze(name, data, self._norm(norm))

    def _norm(self, name: str | None) -> tuple[str, bytes] | None:
        return None if name is None else (name, self._recordings.read(name))
