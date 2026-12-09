from io import BytesIO
from PIL import Image, UnidentifiedImageError
from app.errors import AppError

MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB (SRS FR-04 / NFR-01)
ALLOWED_FORMATS = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}


def validate_and_reencode_image(raw: bytes, rights_confirmed: bool, alt_text: str) -> tuple[bytes, str]:
    """
    Validates magic bytes, rejects SVG/executables/oversized files,
    re-encodes via Pillow, and strips all EXIF metadata.
    """
    if not rights_confirmed:
        raise AppError(422, "RIGHTS_REQUIRED", "You must confirm image ownership rights.")
    if not alt_text or len(alt_text.strip()) < 2:
        raise AppError(422, "ALT_TEXT_REQUIRED", "Descriptive alt text is required for accessibility.")
    if len(raw) == 0 or len(raw) > MAX_UPLOAD_BYTES:
        raise AppError(422, "INVALID_FILE_SIZE", "Image must be between 1 byte and 5 MB.")

    # Explicitly reject SVG/HTML/script/executable prefixes
    head = raw[:64].lstrip().lower()
    if head.startswith((b"<svg", b"<?xml", b"<html", b"<!doctype", b"mz", b"\x7felf", b"#!")):
        raise AppError(422, "UNSUPPORTED_MEDIA_TYPE", "SVG and executable uploads are not allowed.")

    try:
        with Image.open(BytesIO(raw)) as img:
            fmt = (img.format or "").upper()
            if fmt not in ALLOWED_FORMATS:
                raise AppError(422, "UNSUPPORTED_MEDIA_TYPE", "Only JPG, PNG, and WebP images are allowed.")

            # Re-encode into a fresh buffer without EXIF metadata
            clean = img.convert("RGB") if fmt == "JPEG" else img.copy()
            out = BytesIO()
            clean.save(out, format=fmt)
            return out.getvalue(), ALLOWED_FORMATS[fmt]
    except AppError:
        raise
    except (UnidentifiedImageError, OSError) as exc:
        raise AppError(422, "INVALID_IMAGE", "Uploaded file is not a valid JPG, PNG, or WebP image.") from exc
