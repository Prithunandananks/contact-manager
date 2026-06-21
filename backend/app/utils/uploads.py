import os
import uuid
import shutil
from fastapi import HTTPException, UploadFile, status
from app.config import settings

# Whitelist of allowed extensions and MIME types
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
MAX_FILE_SIZE = 2 * 1024 * 1024  # 2MB in bytes

def save_profile_image(file: UploadFile) -> str:
    """Validate and save a profile image file safely, returning its relative path."""
    
    # 1. Validate MIME type
    if not file.content_type or file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image format. Only JPEG, PNG, and WEBP MIME types are permitted."
        )

    # 2. Validate file extension (case-insensitive)
    original_filename = file.filename or ""
    _, file_extension = os.path.splitext(original_filename.lower())
    if file_extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file extension. Only .jpg, .jpeg, .png, and .webp extensions are permitted."
        )

    # 3. Validate file size
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)  # Reset file pointer

    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File too large: {file_size / (1024 * 1024):.2f}MB. Maximum allowed size is 2MB."
        )

    # 4. Generate unique secure filename
    # Map the MIME type to a strict suffix to prevent double-extension bypasses (e.g. malicious.png.php)
    mime_to_ext_map = {
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp"
    }
    
    safe_extension = mime_to_ext_map.get(file.content_type, file_extension)
    
    unique_filename = f"{uuid.uuid4().hex}{safe_extension}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)

    # Save file to disk
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not save profile image on server: {str(e)}"
        )

    return f"/{settings.UPLOAD_DIR}/{unique_filename}"

def delete_profile_image(relative_path: str):
    """Delete a profile image from the upload directory safely, preventing path traversal."""
    if not relative_path:
        return
    
    # Strip leading slash if present
    clean_path = relative_path.lstrip("/")
    
    # Ensure it points strictly within our uploads folder to prevent directory traversal
    if not clean_path.startswith(settings.UPLOAD_DIR):
        return

    full_path = os.path.abspath(clean_path)
    base_dir = os.path.abspath(settings.UPLOAD_DIR)

    # Check path safety before deleting
    if os.path.commonpath([full_path, base_dir]) == base_dir:
        if os.path.exists(full_path):
            try:
                os.remove(full_path)
            except Exception:
                pass  # Suppress removal errors silently
