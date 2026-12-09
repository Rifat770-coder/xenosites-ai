import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { validateIntake } from "@/lib/intake-validation";
import { readDb, writeDb } from "@/lib/store";
import { BusinessCategory, BusinessIntake, SupportedCategory } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  const { id } = await params;
  const db = readDb();
  const business = db.businesses.find((b) => b.id === id && b.ownerId === session.sub);
  // Cross-tenant access returns 404 (SRS 6.4)
  if (!business) {
    return apiError(404, "NOT_FOUND", "Business not found.");
  }

  try {
    const body = (await req.json()) as {
      intake?: BusinessIntake;
      confirmedCategory?: SupportedCategory;
      classificationOverride?: {
        predicted: BusinessCategory;
        confirmed: SupportedCategory;
        confidence: number;
      };
    };

    const nextCategory = body.confirmedCategory ?? business.confirmedCategory;
    const nextIntake = body.intake ?? business.intake;

    if (body.intake) {
      const validation = validateIntake(nextIntake, nextCategory);
      if (!validation.valid) {
        return apiError(
          422,
          "INTAKE_VALIDATION_FAILED",
          "Please complete the required fields.",
          validation.fieldErrors
        );
      }
      business.intake = { ...nextIntake, schemaVersion: "1.1" };
      business.name = nextIntake.businessName.trim();
      business.description = nextIntake.description.trim();
      business.language = nextIntake.language;
    }

    if (body.confirmedCategory) {
      business.confirmedCategory = body.confirmedCategory;
    }

    if (body.classificationOverride) {
      business.classificationOverride = {
        ...body.classificationOverride,
        overriddenAt: new Date().toISOString(),
      };
    }

    business.updatedAt = new Date().toISOString();
    writeDb(db);

    return NextResponse.json({ business });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON payload.");
  }
}
