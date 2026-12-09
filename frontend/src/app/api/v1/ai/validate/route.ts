import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { inspectWebsiteVersion } from "@/lib/ai/inspector";
import { readDb } from "@/lib/store";
import { SiteConfig } from "@/lib/types";

export async function POST(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  try {
    const body = (await req.json()) as {
      websiteId?: string;
      config?: SiteConfig;
    };

    const db = readDb();
    const website = db.websites.find(
      (w) => w.id === body.websiteId && w.ownerId === session.sub
    );
    if (!website) return apiError(404, "NOT_FOUND", "Website not found.");

    const business = db.businesses.find((b) => b.id === website.businessId)!;
    const template = db.templates.find((t) => t.id === website.templateId)!;

    const latestVersion = db.versions
      .filter((v) => v.websiteId === website.id)
      .sort((a, b) => b.revision - a.revision)[0];

    const configToCheck = body.config ?? latestVersion?.config;
    if (!configToCheck) {
      return apiError(422, "NO_CONFIG", "No website draft config available to inspect.");
    }

    const validationResult = inspectWebsiteVersion({
      category: business.confirmedCategory ?? "restaurant",
      intake: business.intake,
      config: configToCheck,
      template,
    });

    return NextResponse.json({ validationResult });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON payload.");
  }
}
