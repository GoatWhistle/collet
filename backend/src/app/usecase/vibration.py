import asyncio

from app.domain.vibration import VelocityAnalysis
from app.usecase.interface import VelocityAnalyzer, VibrationRecordings


class VibrationAnalysis:
    def __init__(self, recordings: VibrationRecordings, analyzer: VelocityAnalyzer) -> None:
        self._recordings = recordings
        self._analyzer = analyzer
        self._cache: dict[str, VelocityAnalysis] = {}
        self._lock = asyncio.Lock()

    def names(self) -> tuple[str, ...]:
        return self._recordings.names()

    async def stored(self, name: str) -> VelocityAnalysis:
        async with self._lock:
            cached = self._cache.get(name)
            if cached is None:
                cached = await self._analyzer.analyze(name, self._recordings.read(name))
                self._cache[name] = cached
            return cached

    async def uploaded(self, name: str, data: bytes) -> VelocityAnalysis:
        return await self._analyzer.analyze(name, data)
