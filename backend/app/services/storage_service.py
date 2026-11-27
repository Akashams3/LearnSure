"""Reusable file storage service for uploaded project archives and temporary extraction trees."""

import os
import shutil
import time
from fastapi import HTTPException, UploadFile, status
from app.core.config import settings
from app.core.logging_config import get_logger

logger = get_logger("learnsure.storage")

CHUNK_SIZE_BYTES = 64 * 1024  # 64 KB streaming chunks


class StorageService:
    """Encapsulates local temporary archive storage with upload byte caps."""

    def __init__(self, upload_dir: str | None = None):
        self.upload_dir = upload_dir or settings.UPLOAD_DIR
        os.makedirs(self.upload_dir, exist_ok=True)

    def build_safe_upload_path(self, student_id: str, original_filename: str) -> str:
        safe_base = os.path.basename(original_filename or "project.zip")
        safe_base = "".join(c if c.isalnum() or c in "._-" else "_" for c in safe_base)
        safe_name = f"{student_id[:8]}_{int(time.time() * 1000)}_{safe_base}"
        return os.path.join(self.upload_dir, safe_name)

    def save_zip_streamed(self, upload_file: UploadFile, student_id: str, max_mb: int | None = None) -> str:
        """Stream UploadFile to disk in bounded chunks, rejecting payloads exceeding MAX_ZIP_UPLOAD_MB."""
        limit_mb = max_mb or settings.MAX_ZIP_UPLOAD_MB
        max_bytes = limit_mb * 1024 * 1024
        file_path = self.build_safe_upload_path(student_id, upload_file.filename or "archive.zip")

        total_written = 0
        try:
            upload_file.file.seek(0)
            with open(file_path, "wb") as buffer:
                while True:
                    chunk = upload_file.file.read(CHUNK_SIZE_BYTES)
                    if not chunk:
                        break
                    total_written += len(chunk)
                    if total_written > max_bytes:
                        raise HTTPException(
                            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                            detail=f"ZIP upload exceeds the maximum allowed size of {limit_mb} MB.",
                        )
                    buffer.write(chunk)
        except HTTPException:
            self.safe_remove_file(file_path)
            raise
        except Exception as exc:
            self.safe_remove_file(file_path)
            logger.error("Failed streaming ZIP upload: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to store uploaded archive.",
            )

        if total_written == 0:
            self.safe_remove_file(file_path)
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded ZIP file is empty.")

        return file_path

    @staticmethod
    def safe_remove_file(path: str | None) -> None:
        if not path:
            return
        try:
            if os.path.exists(path):
                os.remove(path)
        except Exception:
            pass

    @staticmethod
    def safe_remove_dir(path: str | None) -> None:
        if not path:
            return
        try:
            if os.path.exists(path):
                shutil.rmtree(path, ignore_errors=True)
        except Exception:
            pass


storage_service = StorageService()
