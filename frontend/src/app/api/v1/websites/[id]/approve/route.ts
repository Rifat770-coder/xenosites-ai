import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { inspectWebsiteVersion } from "@/lib/ai/inspector";
import { readDb, writeDb } from "@/lib/store";

export async function POST(
  req: NextRequest,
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

  const body = (await req.json().catch(() => ({}))) as { versionId?: string };
  const versions = db.versions
    .filter((v) => v.websiteId === website.id)
    .sort((a, b) => b.revision - a.revision);
  const target = body.versionId
    ? versions.find((v) => v.id === body.versionId)
    : versions[0];

  if (!target) {
    return apiError(404, "VERSION_NOT_FOUND", "No website draft revision found to approve.");
  }

  const business = db.businesses.find((b) => b.id === website.businessId)!;
  const template = db.templates.find((t) => t.id === website.templateId)!;

  // Re-run deterministic quality gate before approving
  const validation = inspectWebsiteVersion({
    category: business.confirmedCategory ?? "restaurant",
    intake: business.intake,
    config: target.config,
    template,
  });
  target.validationResult = validation;

  if (!validation.passed) {
    writeDb(db);
    return apiError(
      422,
      "BLOCKING_ISSUES_PRESENT",
      `Cannot approve revision ${target.revision}: ${validation.blockingCount} blocking quality issue(s) must be fixed first.`
    );
  }

  target.status = "approved";
  target.approvedBy = session.sub;
  target.approvedAt = new Date().toISOString();
  website.currentStep = 5;
  website.updatedAt = new Date().toISOString();
  writeDb(db);

  return NextResponse.json({ version: target, website });
}
