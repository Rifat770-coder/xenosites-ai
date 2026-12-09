import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { newId, readDb, writeDb } from "@/lib/store";
import { Website } from "@/lib/types";

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 36) || "my-site"
  );
}

export async function POST(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  try {
    const body = (await req.json()) as {
      businessId?: string;
      templateId?: string;
      slug?: string;
    };

    const db = readDb();
    const business = db.businesses.find(
      (b) => b.id === body.businessId && b.ownerId === session.sub
    );
    if (!business) {
      return apiError(404, "NOT_FOUND", "Business not found.");
    }

    const template =
      db.templates.find((t) => t.id === body.templateId || t.slug === body.templateId) ??
      db.templates.find((t) => t.category === (business.confirmedCategory || "restaurant"));

    if (!template) {
      return apiError(422, "INVALID_TEMPLATE", "Selected template is not available.");
    }

    let baseSlug = slugify(body.slug || business.name);
    let candidate = baseSlug;
    let suffix = 2;
    while (db.websites.some((w) => w.slug === candidate)) {
      candidate = `${baseSlug}-${suffix++}`;
    }

    const now = new Date().toISOString();
    const website: Website = {
      id: newId("site"),
      businessId: business.id,
      ownerId: session.sub,
      slug: candidate,
      templateId: template.id,
      locale: business.language,
      publishedVersionId: null,
      isPublished: false,
      currentStep: 2,
      createdAt: now,
      updatedAt: now,
    };

    db.websites.push(website);
    writeDb(db);

    return NextResponse.json({ website }, { status: 201 });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON payload.");
  }
}
