import os
import shutil
import uuid
import zipfile

from app.core.config import settings
from app.models.project_verify.project_context import ProjectContext


class ZipService:
    """Handles ZIP validation (Zip Slip + ZIP bomb caps) and extraction into ProjectContext."""

    EXTRACT_ROOT = settings.EXTRACT_DIR

    def __init__(self):
        os.makedirs(self.EXTRACT_ROOT, exist_ok=True)

    def process(self, context: ProjectContext) -> ProjectContext:
        """Validate and extract uploaded ZIP archive safely with entry and uncompressed size caps."""
        if not os.path.exists(context.zip_path):
            raise FileNotFoundError("Uploaded ZIP file not found.")

        if not zipfile.is_zipfile(context.zip_path):
            raise ValueError("Invalid ZIP file.")

        project_id = str(uuid.uuid4())
        extract_path = os.path.join(self.EXTRACT_ROOT, project_id)
        os.makedirs(extract_path, exist_ok=True)

        max_entries = settings.MAX_ZIP_ENTRIES
        max_extracted_bytes = settings.MAX_EXTRACTED_MB * 1024 * 1024

        try:
            with zipfile.ZipFile(context.zip_path, "r") as zip_ref:
                infos = zip_ref.infolist()
                if not infos:
                    raise ValueError("The ZIP archive is empty.")

                if len(infos) > max_entries:
                    raise ValueError(
                        f"ZIP archive contains too many entries ({len(infos)} > {max_entries} limit)."
                    )

                resolved_extract_root = os.path.abspath(extract_path)
                total_uncompressed = 0
                has_files = False

                for member in infos:
                    target_path = os.path.abspath(
                        os.path.join(resolved_extract_root, member.filename)
                    )
                    if (
                        not target_path.startswith(resolved_extract_root + os.sep)
                        and target_path != resolved_extract_root
                    ):
                        raise ValueError(
                            f"Path traversal attempt detected in ZIP: {member.filename}"
                        )
                    total_uncompressed += max(0, member.file_size)
                    if total_uncompressed > max_extracted_bytes:
                        raise ValueError(
                            f"Uncompressed ZIP size exceeds the {settings.MAX_EXTRACTED_MB} MB safety limit."
                        )
                    if not member.is_dir():
                        has_files = True

                if not has_files:
                    raise ValueError("Empty project: No files found in the ZIP archive.")

                for member in infos:
                    zip_ref.extract(member, resolved_extract_root)

                context.metadata["files_in_zip"] = len(infos)

        except Exception as e:
            shutil.rmtree(extract_path, ignore_errors=True)
            if isinstance(e, ValueError):
                raise e
            raise ValueError(f"Failed to extract ZIP: {str(e)}")

        context.project_id = project_id
        context.extract_path = extract_path
        return context
