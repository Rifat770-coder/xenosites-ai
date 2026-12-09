import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import {
  callConfiguredLlmJson,
  getSafeProviderStatus,
  LlmProviderKind,
  saveStoredProvider,
} from "@/lib/ai/provider";

export async function GET() {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");
  return NextResponse.json({ config: getSafeProviderStatus() });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  try {
    const body = (await req.json()) as {
      provider?: LlmProviderKind;
      baseUrl?: string;
      apiKey?: string;
      model?: string;
      extraHeaders?: Record<string, string>;
    };

    const provider = body.provider ?? "custom";
    if (!["custom", "gemini", "openai"].includes(provider)) {
      return apiError(422, "INVALID_PROVIDER", "Provider must be custom, gemini, or openai.");
    }

    const baseUrl = (body.baseUrl ?? "").trim();
    if (provider === "custom") {
      if (!baseUrl.startsWith("http://") && !baseUrl.startsWith("https://")) {
        return apiError(
          422,
          "INVALID_BASE_URL",
          "Custom API Base URL must start with http:// or https://."
        );
      }
    }

    const model = (body.model ?? "").trim();
    if (model.length < 2) {
      return apiError(422, "INVALID_MODEL", "Model name is required.");
    }

    const updated = saveStoredProvider({
      provider,
      baseUrl:
        provider === "openai"
          ? "https://api.openai.com/v1"
          : provider === "gemini"
            ? "https://generativelanguage.googleapis.com/v1beta"
            : baseUrl,
      apiKey: body.apiKey,
      model,
      extraHeaders: body.extraHeaders,
    });

    return NextResponse.json({ config: updated });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON payload.");
  }
}

export async function POST() {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  try {
    const res = await callConfiguredLlmJson({
      systemPrompt: 'Reply ONLY with JSON: {"ok": true, "message": "connected"}',
      userPrompt: "Ping connection test.",
      maxTokens: 64,
    });
    return NextResponse.json({
      ok: true,
      provider: res.provider,
      model: res.model,
      latencyMs: res.latencyMs,
      reply: res.json,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Connection test failed.";
    return apiError(502, "PROVIDER_TEST_FAILED", msg);
  }
}
