import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { inspectWebsiteVersion } from "@/lib/ai/inspector";
import { getActiveSubscriptionForOwner, readDb, writeDb } from "@/lib/store";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  const { id } = await params;
  const db = readDb();
  const website = db.websites.find((w) => w.id === id && w.ownerId === session.sub);
  if (!website) return apiError(404, "NOT_FOUND", "Website not found.");

  const activeSub = getActiveSubscriptionForOwner(db, session.sub);
  if (!activeSub) {
    return apiError(402, "SUBSCRIPTION_REQUIRED", "An active TEST MODE plan is required to rollback.");
  }

  const body = (await req.json().catch(() => ({}))) as { versionId?: string };
  const target = db.versions.find(
    (v) => v.id === body.versionId && v.websiteId === website.id && v.status === "approved"
  );
  if (!target) {
    return apiError(404, "APPROVED_VERSION_NOT_FOUND", "Target approved version not found.");
  }

  const business = db.businesses.find((b) => b.id === website.businessId)!;
  const template = db.templates.find((t) => t.id === website.templateId)!;
  const validation = inspectWebsiteVersion({
    category: business.confirmedCategory ?? "restaurant",
    intake: business.intake,
    config: target.config,
    template,
  });

  if (!validation.passed) {
    return apiError(422, "BLOCKING_ISSUES_PRESENT", "Target version failed revalidation.");
  }

  website.publishedVersionId = target.id;
  website.isPublished = true;
  website.updatedAt = new Date().toISOString();
  writeDb(db);

  return NextResponse.json({
    website,
    rolledBackToRevision: target.revision,
    publishedUrl: `/s/${website.slug}`,
  });
}
