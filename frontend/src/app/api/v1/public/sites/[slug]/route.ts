import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/auth";
import { getActiveSubscriptionForOwner, readDb } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const db = readDb();
  const website = db.websites.find((w) => w.slug === slug && w.isPublished);
  if (!website || !website.publishedVersionId) {
    return apiError(404, "SITE_NOT_FOUND", "Published site not found.");
  }

  // Lazy subscription expiry check on public read (SRS 10.2)
  const activeSub = getActiveSubscriptionForOwner(db, website.ownerId);
  if (!activeSub) {
    return apiError(404, "SITE_UNAVAILABLE", "This site is currently offline.");
  }

  const version = db.versions.find(
    (v) => v.id === website.publishedVersionId && v.websiteId === website.id && v.status === "approved"
  );
  if (!version) {
    return apiError(404, "SNAPSHOT_NOT_FOUND", "Published snapshot not found.");
  }

  const template = db.templates.find((t) => t.id === website.templateId);

  return NextResponse.json({
    slug: website.slug,
    revision: version.revision,
    template: template
      ? { name: template.name, layoutStyle: template.layoutStyle, category: template.category }
      : null,
    config: version.config,
  });
}
