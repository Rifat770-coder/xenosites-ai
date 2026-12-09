import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");
  if (session.role !== "admin") {
    return apiError(403, "FORBIDDEN", "Administrator access required.");
  }

  const { id } = await params;
  const db = readDb();
  const site = db.websites.find((w) => w.id === id);
  if (!site) return apiError(404, "NOT_FOUND", "Site not found.");

  // Admin moderation: unpublish without editing tenant content (FR-15)
  site.isPublished = false;
  site.updatedAt = new Date().toISOString();
  writeDb(db);

  return NextResponse.json({ website: site });
}
