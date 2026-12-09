import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { newId, readDb, writeDb } from "@/lib/store";
import { PLAN_CATALOG } from "@/lib/types";

export async function POST(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  try {
    const body = (await req.json()) as {
      subscriptionId?: string;
      eventId?: string;
      action?: "complete" | "fail" | "cancel";
    };

    const db = readDb();
    const sub = db.subscriptions.find(
      (s) => s.id === body.subscriptionId && s.ownerId === session.sub
    );
    if (!sub) {
      return apiError(404, "NOT_FOUND", "Pending subscription not found.");
    }

    const eventId = body.eventId?.trim() || `evt_test_${sub.id}_${body.action ?? "complete"}`;
    // Deduplicate payment events by unique eventId (SRS 10.2)
    const existingPayment = db.payments.find((p) => p.eventId === eventId);
    if (existingPayment) {
      return NextResponse.json({
        subscription: sub,
        payment: existingPayment,
        deduplicated: true,
      });
    }

    const action = body.action ?? "complete";
    if (action === "fail") {
      sub.status = "failed";
    } else if (action === "cancel") {
      sub.status = "canceled";
    } else {
      // Deactivate any previous active subscription for this owner
      for (const s of db.subscriptions) {
        if (s.ownerId === session.sub && s.id !== sub.id && s.status === "active") {
          s.status = "canceled";
        }
      }
      sub.status = "active";
    }

    const payment = {
      id: newId("pay"),
      subscriptionId: sub.id,
      eventId,
      amountMinor: PLAN_CATALOG[sub.plan].priceUsd * 100,
      currency: "USD",
      status:
        action === "complete"
          ? ("succeeded" as const)
          : action === "fail"
            ? ("failed" as const)
            : ("canceled" as const),
      source: "test" as const,
      createdAt: new Date().toISOString(),
    };

    db.payments.push(payment);
    writeDb(db);

    return NextResponse.json({
      subscription: sub,
      payment,
      testModeNotice: "TEST MODE payment recorded server-side.",
    });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON payload.");
  }
}
