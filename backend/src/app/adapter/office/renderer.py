import asyncio
import io
import zipfile

from app.adapter.office.docx_cards import operation_cards, route_card
from app.adapter.office.docx_summary import summary
from app.adapter.office.sketch_pdf import register_font, sketch
from app.adapter.office.xlsx_book import workbook
from app.domain.geometry import Shape
from app.domain.report import RunReport
from app.usecase.dto import DocumentFile

DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
FONT_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    "/Library/Fonts/Arial Unicode.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
)


class OfficeRenderer:
    def __init__(self, font_path: str | None = None) -> None:
        candidates = (font_path, *FONT_CANDIDATES) if font_path else FONT_CANDIDATES
        self._font = register_font(candidates)

    async def render(self, report: RunReport, shape: Shape) -> tuple[DocumentFile, ...]:
        return await asyncio.to_thread(self._render, report, shape)

    def _render(self, report: RunReport, shape: Shape) -> tuple[DocumentFile, ...]:
        part = report.task.part_id
        files = [
            DocumentFile(
                kind="route_card",
                filename=f"{part}_МК.docx",
                media_type=DOCX,
                content=route_card(report),
            ),
            DocumentFile(
                kind="operation_cards",
                filename=f"{part}_ОК_и_ОК-ТК.docx",
                media_type=DOCX,
                content=operation_cards(report),
            ),
            DocumentFile(
                kind="summary",
                filename=f"{part}_сводка_прогноз_вопросы.docx",
                media_type=DOCX,
                content=summary(report),
            ),
            DocumentFile(
                kind="workbook",
                filename=f"{part}_МК_ОК.xlsx",
                media_type=XLSX,
                content=workbook(report),
            ),
        ]
        card = next((c for c in report.cards if c.sketch), None)
        if card is not None:
            files.append(
                DocumentFile(
                    kind="sketch",
                    filename=f"{part}_{card.sketch}.pdf",
                    media_type="application/pdf",
                    content=sketch(report, shape, card, self._font),
                )
            )
        files.append(
            DocumentFile(
                kind="package",
                filename=f"{part}_комплект.zip",
                media_type="application/zip",
                content=_zip(files),
            )
        )
        return tuple(files)


def _zip(files: list[DocumentFile]) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for document in files:
            archive.writestr(document.filename, document.content)
    return buffer.getvalue()
