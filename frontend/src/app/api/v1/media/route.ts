import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { checkRateLimit, newId } from "@/lib/store";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB (FR-04 / NFR-01)

function detectImageMagic(buf: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export async function POST(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  if (!checkRateLimit(`media:${session.sub}`, 20, 60_000)) {
    return apiError(429, "RATE_LIMITED", "Upload rate limit exceeded.");
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const altText = String(formData.get("altText") ?? "").trim();
    const rightsConfirmed = String(formData.get("rightsConfirmed") ?? "") === "true";

    if (!rightsConfirmed) {
      return apiError(422, "RIGHTS_REQUIRED", "You must confirm image ownership rights.");
    }
    if (altText.length < 2) {
      return apiError(422, "ALT_TEXT_REQUIRED", "Descriptive alt text is required.");
    }
    if (!(file instanceof File)) {
      return apiError(422, "FILE_REQUIRED", "Image file is required.");
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return apiError(422, "INVALID_FILE_SIZE", "Image must be 5 MB or smaller.");
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const mimeType = detectImageMagic(bytes);
    if (!mimeType) {
      return apiError(
        422,
        "UNSUPPORTED_MEDIA_TYPE",
        "Only valid JPG, PNG, and WebP images are allowed (SVG and executables rejected)."
      );
    }

    const id = newId("asset");
    const dataUrl = `data:${mimeType};base64,${Buffer.from(bytes).toString("base64")}`;

    return NextResponse.json(
      {
        asset: {
          id,
          mimeType,
          size: file.size,
          altText,
          rightsConfirmed: true,
          isPublic: false,
          previewUrl: dataUrl,
        },
      },
      { status: 201 }
    );
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid multipart upload.");
  }
}
