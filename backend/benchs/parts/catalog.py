from benchs.parts.panels import PANELS
from benchs.parts.plates import PLATES
from benchs.parts.spec import PartSpec

PARTS: tuple[PartSpec, ...] = (*PLATES, *PANELS)
