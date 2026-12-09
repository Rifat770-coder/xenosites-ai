import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { classifyBusiness } from "@/lib/ai/classifier";
import { checkRateLimit, newId, readDb, writeDb } from "@/lib/store";

export async function POST(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  if (!checkRateLimit(`ai:classify:${session.sub}`, 60, 60_000)) {
    return apiError(429, "RATE_LIMITED", "Too many classification requests.");
  }

  try {
    const start = Date.now();
    const body = (await req.json()) as {
      name?: string;
      description?: string;
      extraText?: string;
      websiteId?: string;
    };

    const result = classifyBusiness({
      name: body.name ?? "",
      description: body.description ?? "",
      extraText: body.extraText,
    });

    const db = readDb();
    db.logs.push({
      id: newId("log"),
      jobId: null,
      websiteId: body.websiteId ?? null,
      kind: "classify",
      model: result.modelVersion,
      promptVersion: "n/a",
      schemaVersion: "1.1",
      latencyMs: Date.now() - start,
      validationSummary: `pred=${result.category} conf=${result.confidence} abstain=${result.abstain}`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);

    return NextResponse.json(result);
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON payload.");
  }
}
