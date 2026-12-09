import { NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { getActiveSubscriptionForOwner, getCurrentPeriodKey, readDb } from "@/lib/store";
import { PLAN_CATALOG } from "@/lib/types";

export async function GET() {
  const session = await getSessionPayload();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in required.");
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === session.sub);
  if (!user) {
    return apiError(401, "UNAUTHENTICATED", "Account not found.");
  }

  const websites = db.websites
    .filter((w) => w.ownerId === user.id)
    .map((w) => {
      const biz = db.businesses.find((b) => b.id === w.businessId);
      const tpl = db.templates.find((t) => t.id === w.templateId);
      const siteVersions = db.versions
        .filter((v) => v.websiteId === w.id)
        .sort((a, b) => b.revision - a.revision);
      const latestVersion = siteVersions[0] ?? null;
      const publishedVersion = w.publishedVersionId
        ? siteVersions.find((v) => v.id === w.publishedVersionId) ?? null
        : null;

      return {
        ...w,
        businessName: biz?.name ?? "Untitled site",
        category: biz?.confirmedCategory ?? "restaurant",
        templateName: tpl?.name ?? "Template",
        latestRevision: latestVersion?.revision ?? 0,
        latestStatus: latestVersion?.status ?? "draft",
        blockingCount: latestVersion?.validationResult.blockingCount ?? 0,
        firstBlockingMessage:
          latestVersion?.validationResult.issues.find((i) => i.severity === "blocking")?.message ??
          null,
        publishedRevision: publishedVersion?.revision ?? null,
      };
    });

  const ownerSiteIds = new Set(websites.map((w) => w.id));
  const enquiries = db.enquiries
    .filter((e) => ownerSiteIds.has(e.websiteId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const activeSub = getActiveSubscriptionForOwner(db, user.id);
  const plan = activeSub ? PLAN_CATALOG[activeSub.plan] : null;
  const periodKey = getCurrentPeriodKey();
  const ownerBizIds = new Set(db.businesses.filter((b) => b.ownerId === user.id).map((b) => b.id));
  const generationsUsed = db.usageEvents.filter(
    (u) => ownerBizIds.has(u.businessId) && u.counted && u.periodKey === periodKey
  ).length;

  return NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    subscription: activeSub,
    plan,
    usage: {
      publishedSites: websites.filter((w) => w.isPublished).length,
      maxSites: plan?.maxSites ?? 0,
      generationsUsed,
      maxGenerations: plan?.maxGenerationsPerMonth ?? 5,
      unreadEnquiries: enquiries.filter((e) => e.status === "unread").length,
    },
    websites,
    enquiries,
  });
}
