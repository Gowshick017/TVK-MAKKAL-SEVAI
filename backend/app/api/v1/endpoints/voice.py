from typing import Annotated, Any

from fastapi import APIRouter, Depends, File, Form, UploadFile
from pydantic import BaseModel

from app.core.rate_limit import enforce_rate_limit
from app.services.voice_ai_service import (
    store_private_audio,
    transcribe_with_faster_whisper,
)

router = APIRouter(prefix="/voice", tags=["voice"])


class VoiceProcessResponse(BaseModel):
    stored_audio_filename: str
    original_filename: str
    content_type: str
    size_bytes: int
    ai_status: str
    transcript: str | None = None
    detected_language: str | None = None
    classification: dict[str, Any] | None = None
    error: str | None = None


@router.post(
    "/process",
    response_model=VoiceProcessResponse,
    dependencies=[Depends(enforce_rate_limit("voice_process", max_requests=15, window_seconds=60))],
)
async def process_voice_audio(
    audio: UploadFile = File(...),
    language_hint: Annotated[str, Form()] = "auto",
) -> VoiceProcessResponse:
    """Securely store audio and transcribe with FFmpeg + Faster-Whisper."""
    if language_hint not in ("auto", "ta", "en"):
        language_hint = "auto"

    stored = await store_private_audio(audio)
    transcript, detected_lang, stt_error = transcribe_with_faster_whisper(
        stored["file_path"], language_hint=language_hint
    )

    if transcript is None:
        return VoiceProcessResponse(
            stored_audio_filename=stored["stored_filename"],
            original_filename=stored["original_filename"],
            content_type=stored["content_type"],
            size_bytes=stored["size_bytes"],
            ai_status="failed",
            transcript=None,
            detected_language=detected_lang,
            classification=None,
            error=stt_error,
        )

    return VoiceProcessResponse(
        stored_audio_filename=stored["stored_filename"],
        original_filename=stored["original_filename"],
        content_type=stored["content_type"],
        size_bytes=stored["size_bytes"],
        ai_status="completed",
        transcript=transcript,
        detected_language=detected_lang,
        classification=None,
        error=None,
    )
