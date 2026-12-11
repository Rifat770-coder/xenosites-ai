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

function isBlockedSsrfHost(hostname: string, isProd: boolean): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "metadata.google.internal" ||
    host === "0.0.0.0" ||
    host === "::" ||
    host.startsWith("169.254.") ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return true;
  }
  if (isProd && (host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".local"))) {
    return true;
  }
  return false;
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
      let parsed: URL;
      try {
        parsed = new URL(baseUrl);
      } catch {
        return apiError(422, "INVALID_BASE_URL", "Custom API Base URL must be a valid URL.");
      }
      const isProd = process.env.NODE_ENV === "production";
      const allowedSchemes = isProd ? ["https:"] : ["http:", "https:"];
      if (!allowedSchemes.includes(parsed.protocol)) {
        return apiError(
          422,
          "INVALID_BASE_URL",
          isProd
            ? "Custom API Base URL must use https:// in production."
            : "Custom API Base URL must start with http:// or https://."
        );
      }
      if (isBlockedSsrfHost(parsed.hostname, isProd)) {
        return apiError(
          422,
          "BLOCKED_BASE_URL",
          "Private, link-local, and cloud metadata hosts are not allowed."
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
