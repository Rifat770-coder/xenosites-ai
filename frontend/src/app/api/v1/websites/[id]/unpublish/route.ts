import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { deletePublishedSnapshot } from "@/lib/backend";
import { readDb, writeDb } from "@/lib/store";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  const { id } = await params;
  const db = readDb();
  const website = db.websites.find((w) => w.id === id && w.ownerId === session.sub);
  if (!website) {
    return apiError(404, "NOT_FOUND", "Website not found.");
  }

  // History and drafts retained (SRS 6.2)
  website.isPublished = false;
  website.updatedAt = new Date().toISOString();
  writeDb(db);
  await deletePublishedSnapshot(website.slug);

  return NextResponse.json({ website });
}
