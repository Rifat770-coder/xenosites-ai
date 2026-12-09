import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { newId, readDb, writeDb } from "@/lib/store";
import { PLAN_CATALOG, PlanTier, Subscription } from "@/lib/types";

export async function POST(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  try {
    const body = (await req.json()) as {
      plan?: PlanTier;
      businessId?: string;
    };

    const plan = body.plan;
    if (!plan || !PLAN_CATALOG[plan]) {
      return apiError(422, "INVALID_PLAN", "Choose basic, professional, or premium.");
    }

    const db = readDb();
    const business = body.businessId
      ? db.businesses.find((b) => b.id === body.businessId && b.ownerId === session.sub)
      : db.businesses.find((b) => b.ownerId === session.sub);

    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const pendingSub: Subscription = {
      id: newId("sub"),
      businessId: business?.id ?? "default",
      ownerId: session.sub,
      plan,
      status: "pending",
      periodStart: now.toISOString(),
      periodEnd: periodEnd.toISOString(),
      providerReference: `test_checkout_${newId("ref")}`,
      isTestMode: true,
    };

    db.subscriptions.push(pendingSub);
    writeDb(db);

    return NextResponse.json(
      {
        subscription: pendingSub,
        planDetails: PLAN_CATALOG[plan],
        testModeNotice: "TEST MODE: no real payment or card data is collected.",
      },
      { status: 201 }
    );
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid checkout payload.");
  }
}
