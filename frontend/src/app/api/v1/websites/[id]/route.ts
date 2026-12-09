import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { inspectWebsiteVersion } from "@/lib/ai/inspector";
import { getActiveSubscriptionForOwner, newId, readDb, writeDb } from "@/lib/store";
import { SiteConfig, WebsiteVersion } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  const { id } = await params;
  const db = readDb();
  const website = db.websites.find((w) => w.id === id && w.ownerId === session.sub);
  // Cross-tenant returns 404 (SRS 6.4)
  if (!website) {
    return apiError(404, "NOT_FOUND", "Website not found.");
  }

  const business = db.businesses.find((b) => b.id === website.businessId)!;
  const template = db.templates.find((t) => t.id === website.templateId)!;
  const versions = db.versions
    .filter((v) => v.websiteId === website.id)
    .sort((a, b) => b.revision - a.revision);
  const subscription = getActiveSubscriptionForOwner(db, session.sub);

  return NextResponse.json({
    website,
    business,
    template,
    versions,
    latestVersion: versions[0] ?? null,
    subscription,
  });
}

export async function PATCH(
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

  try {
    const body = (await req.json()) as {
      expectedRevision?: number;
      config?: SiteConfig;
      templateId?: string;
      slug?: string;
      currentStep?: number;
    };

    if (body.templateId) {
      const tpl = db.templates.find((t) => t.id === body.templateId && t.isActive);
      if (!tpl) return apiError(422, "INVALID_TEMPLATE", "Template not found or inactive.");
      website.templateId = tpl.id;
    }

    if (typeof body.currentStep === "number") {
      website.currentStep = body.currentStep;
    }

    if (body.slug && body.slug !== website.slug) {
      const cleaned = body.slug
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (cleaned.length < 3) {
        return apiError(422, "INVALID_SLUG", "Slug must be at least 3 characters.");
      }
      if (db.websites.some((w) => w.slug === cleaned && w.id !== website.id)) {
        return apiError(409, "SLUG_CONFLICT", "That web address is already taken.");
      }
      website.slug = cleaned;
    }

    let createdVersion: WebsiteVersion | null = null;
    if (body.config) {
      const versions = db.versions
        .filter((v) => v.websiteId === website.id)
        .sort((a, b) => b.revision - a.revision);
      const latest = versions[0];
      const currentRev = latest?.revision ?? 0;

      if (
        typeof body.expectedRevision === "number" &&
        body.expectedRevision !== currentRev
      ) {
        return apiError(
          409,
          "REVISION_CONFLICT",
          `Version conflict: expected revision ${body.expectedRevision}, but latest is revision ${currentRev}. Reload to merge.`
        );
      }

      const business = db.businesses.find((b) => b.id === website.businessId)!;
      const template = db.templates.find((t) => t.id === website.templateId)!;
      const validationResult = inspectWebsiteVersion({
        category: business.confirmedCategory ?? "restaurant",
        intake: business.intake,
        config: body.config,
        template,
      });

      createdVersion = {
        id: newId("ver"),
        websiteId: website.id,
        revision: currentRev + 1,
        parentRevision: currentRev > 0 ? currentRev : null,
        status: validationResult.passed ? "validated" : "draft",
        schemaVersion: "1.1",
        templateVersion: template.version,
        config: body.config,
        validationResult,
        createdBy: session.sub,
        createdAt: new Date().toISOString(),
        approvedBy: null,
        approvedAt: null,
      };

      db.versions.push(createdVersion);
    }

    website.updatedAt = new Date().toISOString();
    writeDb(db);

    return NextResponse.json({
      website,
      version: createdVersion,
    });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON payload.");
  }
}
