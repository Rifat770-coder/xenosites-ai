import { NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { readDb } from "@/lib/store";

export async function GET() {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");
  // Strict admin role guard (FR-15)
  if (session.role !== "admin") {
    return apiError(403, "FORBIDDEN", "Administrator access required.");
  }

  const db = readDb();
  const totalSites = db.websites.length;
  const publishedSites = db.websites.filter((w) => w.isPublished).length;
  const failedJobs = db.jobs.filter(
    (j) => j.status === "failed_validation" || j.status === "failed_upstream"
  ).length;

  const templateUsage = db.templates.map((t) => ({
    ...t,
    sitesCount: db.websites.filter((w) => w.templateId === t.id).length,
  }));

  const tenantSites = db.websites.map((w) => {
    const biz = db.businesses.find((b) => b.id === w.businessId);
    const owner = db.users.find((u) => u.id === w.ownerId);
    const sub = db.subscriptions.find(
      (s) => s.ownerId === w.ownerId && s.status === "active"
    );
    return {
      id: w.id,
      slug: w.slug,
      businessName: biz?.name ?? "Untitled",
      ownerEmail: owner?.email ?? "unknown",
      category: biz?.confirmedCategory ?? "other",
      plan: sub?.plan ?? "none",
      isPublished: w.isPublished,
    };
  });

  return NextResponse.json({
    metrics: {
      totalSites,
      publishedSites,
      totalUsers: db.users.length,
      generationFailures: failedJobs,
      totalGenerations: db.jobs.length,
    },
    templates: templateUsage,
    tenantSites,
  });
}
