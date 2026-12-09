import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { recommendTemplates } from "@/lib/ai/recommender";
import { newId, readDb, writeDb } from "@/lib/store";
import { BusinessIntake, SupportedCategory } from "@/lib/types";

export async function POST(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  try {
    const start = Date.now();
    const body = (await req.json()) as {
      businessId?: string;
      category?: SupportedCategory;
      intake?: BusinessIntake;
    };

    const db = readDb();
    let category = body.category;
    let intake = body.intake;

    if (body.businessId) {
      const biz = db.businesses.find(
        (b) => b.id === body.businessId && b.ownerId === session.sub
      );
      if (!biz) return apiError(404, "NOT_FOUND", "Business not found.");
      category = category ?? biz.confirmedCategory ?? "restaurant";
      intake = intake ?? biz.intake;
    }

    if (!category || !intake) {
      return apiError(422, "VALIDATION_ERROR", "Category and business intake are required.");
    }

    const result = recommendTemplates({
      category,
      intake,
      templates: db.templates,
    });

    db.logs.push({
      id: newId("log"),
      jobId: null,
      websiteId: null,
      kind: "recommend",
      model: result.embeddingBackend,
      promptVersion: "n/a",
      schemaVersion: "1.1",
      latencyMs: Date.now() - start,
      validationSummary: `top=${result.recommendations[0]?.template.slug ?? "none"}`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);

    return NextResponse.json(result);
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid request body.");
  }
}
