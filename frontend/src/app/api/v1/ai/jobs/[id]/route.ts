import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { readDb } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  const { id } = await params;
  const db = readDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) return apiError(404, "NOT_FOUND", "Generation job not found.");

  const website = db.websites.find(
    (w) => w.id === job.websiteId && w.ownerId === session.sub
  );
  if (!website) return apiError(404, "NOT_FOUND", "Generation job not found.");

  const version = job.resultVersionId
    ? db.versions.find((v) => v.id === job.resultVersionId) ?? null
    : null;

  return NextResponse.json({ job, version });
}
