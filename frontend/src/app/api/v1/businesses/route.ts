import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { validateIntake } from "@/lib/intake-validation";
import { newId, readDb, writeDb } from "@/lib/store";
import { Business, BusinessIntake, SupportedCategory } from "@/lib/types";

export async function POST(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  try {
    const body = (await req.json()) as {
      intake?: BusinessIntake;
      confirmedCategory?: SupportedCategory | null;
    };
    if (!body.intake) {
      return apiError(422, "VALIDATION_ERROR", "Intake object is required.");
    }

    const validation = validateIntake(body.intake, body.confirmedCategory);
    if (!validation.valid) {
      return apiError(
        422,
        "INTAKE_VALIDATION_FAILED",
        "Please fix the required business intake fields.",
        validation.fieldErrors
      );
    }

    const db = readDb();
    const now = new Date().toISOString();
    const business: Business = {
      id: newId("biz"),
      ownerId: session.sub,
      name: body.intake.businessName.trim(),
      description: body.intake.description.trim(),
      confirmedCategory: body.confirmedCategory ?? null,
      language: body.intake.language || "en",
      intake: { ...body.intake, schemaVersion: "1.1" },
      createdAt: now,
      updatedAt: now,
    };

    db.businesses.push(business);
    writeDb(db);

    return NextResponse.json({ business }, { status: 201 });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid request body.");
  }
}
