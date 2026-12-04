from fastapi import UploadFile

from app.domain.errors import InvalidCaseFile

MAX_UPLOAD_BYTES = 30 * 1024 * 1024


async def read_upload(upload: UploadFile, label: str) -> bytes:
    data = await upload.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise InvalidCaseFile(f"{label} is larger than 30 MB")
    if not data:
        raise InvalidCaseFile(f"{label} is empty")
    return data
