import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { inspectWebsiteVersion } from "@/lib/ai/inspector";
import { syncPublishedSnapshot } from "@/lib/backend";
import { getActiveSubscriptionForOwner, readDb, writeDb } from "@/lib/store";
import { PLAN_CATALOG } from "@/lib/types";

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

  const body = (await req.json().catch(() => ({}))) as {
    versionId?: string;
    slug?: string;
  };

  // 1. Check active test-mode subscription entitlement
  const sub = getActiveSubscriptionForOwner(db, session.sub);
  if (!sub) {
    return apiError(
      402,
      "SUBSCRIPTION_REQUIRED",
      "An active TEST MODE plan is required to publish. Complete test checkout first."
    );
  }

  // 2. Check plan site limit
  const plan = PLAN_CATALOG[sub.plan];
  const otherPublishedCount = db.websites.filter(
    (w) => w.ownerId === session.sub && w.isPublished && w.id !== website.id
  ).length;
  if (otherPublishedCount >= plan.maxSites) {
    return apiError(
      403,
      "PLAN_SITE_LIMIT_REACHED",
      `Your ${plan.name} plan allows up to ${plan.maxSites} published site(s). Upgrade in TEST MODE to publish more.`
    );
  }

  // 3. Check slug uniqueness if updated
  if (body.slug && body.slug !== website.slug) {
    const cleaned = body.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (cleaned.length < 3) {
      return apiError(422, "INVALID_SLUG", "Public slug must be at least 3 characters.");
    }
    if (db.websites.some((w) => w.slug === cleaned && w.id !== website.id)) {
      return apiError(409, "SLUG_CONFLICT", `The slug "${cleaned}" is already in use.`);
    }
    website.slug = cleaned;
  }

  // 4. Verify exact APPROVED version belonging to THIS website
  const versions = db.versions
    .filter((v) => v.websiteId === website.id)
    .sort((a, b) => b.revision - a.revision);
  const target = body.versionId
    ? versions.find((v) => v.id === body.versionId)
    : versions.find((v) => v.status === "approved");

  if (!target || target.status !== "approved") {
    return apiError(
      422,
      "APPROVAL_REQUIRED",
      "You must approve a validated revision before publishing."
    );
  }

  // 5. Re-verify zero blocking issues
  const business = db.businesses.find((b) => b.id === website.businessId)!;
  const template = db.templates.find((t) => t.id === website.templateId)!;
  const validation = inspectWebsiteVersion({
    category: business.confirmedCategory ?? "restaurant",
    intake: business.intake,
    config: target.config,
    template,
  });

  if (!validation.passed) {
    return apiError(
      422,
      "BLOCKING_ISSUES_PRESENT",
      "Cannot publish: blocking quality issues detected."
    );
  }

  // 6. Atomic publish pointer update + persistent backend snapshot sync (for Vercel serverless)
  website.publishedVersionId = target.id;
  website.isPublished = true;
  website.currentStep = 5;
  website.updatedAt = new Date().toISOString();
  writeDb(db);
  await syncPublishedSnapshot(website.slug, target.config, template.layoutStyle);

  return NextResponse.json({
    website,
    publishedUrl: `/s/${website.slug}`,
    publishedRevision: target.revision,
  });
}
