import logging
import os
import subprocess
import tempfile
import uuid
from pathlib import Path
from typing import Any

from fastapi import UploadFile, status

from app.core.config import get_settings
from app.core.exceptions import AppException

logger = logging.getLogger(__name__)

_WHISPER_MODEL = None


def _get_whisper_model():
    global _WHISPER_MODEL
    if _WHISPER_MODEL is not None:
        return _WHISPER_MODEL
    from faster_whisper import WhisperModel  # type: ignore

    settings = get_settings()
    _WHISPER_MODEL = WhisperModel(
        settings.WHISPER_MODEL_SIZE,
        device=settings.WHISPER_DEVICE,
        compute_type="int8",
    )
    return _WHISPER_MODEL


def convert_to_wav_16k(input_path: Path) -> Path | None:
    """Convert uploaded audio to 16kHz mono WAV using bundled FFmpeg."""
    try:
        import imageio_ffmpeg  # type: ignore

        ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        ffmpeg_exe = "ffmpeg"

    fd, tmp_wav = tempfile.mkstemp(suffix=".wav")
    os.close(fd)
    wav_path = Path(tmp_wav)
    try:
        proc = subprocess.run(
            [
                ffmpeg_exe,
                "-y",
                "-i",
                str(input_path),
                "-ar",
                "16000",
                "-ac",
                "1",
                "-f",
                "wav",
                str(wav_path),
            ],
            capture_output=True,
            timeout=30,
            check=False,
        )
        if proc.returncode == 0 and wav_path.stat().st_size > 44:
            return wav_path
    except Exception as exc:
        logger.warning("FFmpeg conversion failed: %s", exc)

    wav_path.unlink(missing_ok=True)
    return None


async def store_private_audio(upload: UploadFile) -> dict[str, Any]:
    """Validate and store uploaded audio in PRIVATE_UPLOAD_DIR."""
    if not upload.filename:
        raise AppException("Audio file is required.", status_code=400, code="AUDIO_REQUIRED")

    content_type = (upload.content_type or "audio/webm").lower()
    if not content_type.startswith("audio/"):
        raise AppException(
            f"Unsupported audio MIME type: {content_type}",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="UNSUPPORTED_AUDIO_TYPE",
        )

    settings = get_settings()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    data = await upload.read()
    if len(data) == 0:
        raise AppException("Uploaded audio file is empty.", status_code=400, code="EMPTY_AUDIO")
    if len(data) > max_bytes:
        raise AppException(
            f"Audio exceeds {settings.MAX_UPLOAD_SIZE_MB} MB limit.",
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            code="FILE_TOO_LARGE",
        )

    upload_dir = Path(settings.PRIVATE_UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    ext = Path(upload.filename).suffix[:16] or ".webm"
    stored_name = f"{uuid.uuid4().hex}{ext}"
    target_path = upload_dir / stored_name
    with open(target_path, "wb") as out_file:
        out_file.write(data)

    return {
        "stored_filename": stored_name,
        "original_filename": os.path.basename(upload.filename)[:255],
        "content_type": content_type[:120],
        "size_bytes": len(data),
        "file_path": target_path,
    }


def transcribe_with_faster_whisper(
    file_path: Path, language_hint: str = "auto"
) -> tuple[str | None, str | None, str | None]:
    """Convert audio via FFmpeg and transcribe with open-source Faster-Whisper."""
    wav_path = convert_to_wav_16k(file_path)
    target = wav_path or file_path
    try:
        model = _get_whisper_model()
        lang_arg = None if language_hint == "auto" else language_hint
        segments, info = model.transcribe(str(target), language=lang_arg, beam_size=3)
        text = " ".join(seg.text.strip() for seg in segments if seg.text.strip()).strip()
        detected = getattr(info, "language", None)
        if not text:
            return None, detected, "No speech detected in audio recording."
        return text, detected, None
    except Exception as exc:
        logger.warning("Faster-Whisper transcription failed: %s", exc)
        return (
            None,
            None,
            "Open-source speech-to-text could not transcribe this audio; please edit or type manually.",
        )
    finally:
        if wav_path is not None:
            wav_path.unlink(missing_ok=True)
