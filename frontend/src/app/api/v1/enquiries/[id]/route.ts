import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  const { id } = await params;
  const db = readDb();
  const enquiry = db.enquiries.find((e) => e.id === id);
  if (!enquiry) return apiError(404, "NOT_FOUND", "Enquiry not found.");

  // Verify owner owns the website
  const website = db.websites.find(
    (w) => w.id === enquiry.websiteId && w.ownerId === session.sub
  );
  if (!website) return apiError(404, "NOT_FOUND", "Enquiry not found.");

  const body = (await req.json().catch(() => ({}))) as { status?: "unread" | "replied" };
  enquiry.status = body.status === "unread" ? "unread" : "replied";
  writeDb(db);

  return NextResponse.json({ enquiry });
}
