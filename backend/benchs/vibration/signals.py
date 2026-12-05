import struct
from dataclasses import dataclass
from pathlib import Path

import numpy as np

FIRST_BLOCK = 15236
BLOCK_HEADER = 9


@dataclass(frozen=True, slots=True, kw_only=True)
class Recording:
    name: str
    machine: str
    worn: int | None
    channels: tuple[np.ndarray, ...]


LABELS = {
    "новые пластины": ("MAHO-500", 0),
    "средний износ": ("MAHO-500", 0),
    "предельный износ": ("MAHO-500", 1),
}


def read_channels(path: Path) -> tuple[np.ndarray, ...]:
    raw = path.read_bytes()
    offset = FIRST_BLOCK
    channels = []
    while offset + BLOCK_HEADER <= len(raw):
        _, _, count = struct.unpack_from("<BII", raw, offset)
        start = offset + BLOCK_HEADER
        end = start + count * 8
        if count == 0 or end > len(raw):
            break
        channels.append(np.frombuffer(raw[start:end], dtype="<f8"))
        offset = end
    return tuple(channels)


def load_recordings(folder: Path) -> list[Recording]:
    recordings = []
    for path in sorted(folder.glob("*.dat")):
        machine, worn = next(
            (value for key, value in LABELS.items() if key in path.stem), (path.stem, None)
        )
        recordings.append(
            Recording(name=path.stem, machine=machine, worn=worn, channels=read_channels(path))
        )
    return recordings
