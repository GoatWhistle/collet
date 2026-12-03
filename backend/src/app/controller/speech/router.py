from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Request, UploadFile
from pydantic import BaseModel

from app.controller.errors import ErrorResponse
from app.usecase.speech import SpeechRecognition

router = APIRouter(tags=["speech"])


class SpeechStatusResponse(BaseModel):
    available: bool
    model: str
    languages: list[str]
    max_bytes: int


class TranscriptionResponse(BaseModel):
    text: str


def speech_recognition(request: Request) -> SpeechRecognition:
    use_case: SpeechRecognition = request.app.state.speech_recognition
    return use_case


@router.get("/speech", response_model=SpeechStatusResponse)
async def speech_status(
    use_case: Annotated[SpeechRecognition, Depends(speech_recognition)],
) -> SpeechStatusResponse:
    status = await use_case.status()
    return SpeechStatusResponse(
        available=status.available,
        model=status.model,
        languages=list(status.languages),
        max_bytes=status.max_bytes,
    )


@router.post(
    "/audio/transcriptions",
    response_model=TranscriptionResponse,
    responses={
        413: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
)
async def transcribe(
    file: Annotated[UploadFile, File()],
    use_case: Annotated[SpeechRecognition, Depends(speech_recognition)],
    language: Annotated[str, Form()] = "ru",
    model: Annotated[str | None, Form()] = None,
) -> TranscriptionResponse:
    audio = await file.read(use_case.max_bytes + 1)
    transcript = await use_case.transcribe(audio, file.filename or "audio.wav", language)
    return TranscriptionResponse(text=transcript.text)
