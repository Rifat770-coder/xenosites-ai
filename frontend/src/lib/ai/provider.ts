import fs from "fs";
import path from "path";

export type LlmProviderKind = "custom" | "gemini" | "openai";

export interface StoredProviderConfig {
  provider: LlmProviderKind;
  baseUrl: string;
  apiKey: string;
  model: string;
  extraHeaders?: Record<string, string>;
}

export interface SafeProviderStatus {
  provider: LlmProviderKind;
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
  keyPreview: string | null;
  extraHeaders: Record<string, string>;
  source: "saved" | "env" | "unconfigured";
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "xenosites-data")
  : path.join(process.cwd(), "data");
const PROVIDER_FILE = path.join(DATA_DIR, "ai-provider.json");

function parseHeaders(raw?: string): Record<string, string> {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string" && k.trim()) clean[k.trim()] = v;
      }
      return clean;
    }
  } catch {
    // Ignore malformed header JSON
  }
  return {};
}

export function maskSecret(secret: string): string | null {
  const s = secret.trim();
  if (!s) return null;
  if (s.length <= 8) return "••••••••";
  return `${s.slice(0, 4)}••••${s.slice(-4)}`;
}

export function readStoredProvider(): StoredProviderConfig | null {
  try {
    if (fs.existsSync(PROVIDER_FILE)) {
      return JSON.parse(fs.readFileSync(PROVIDER_FILE, "utf8")) as StoredProviderConfig;
    }
  } catch {
    // ignore corrupt file
  }
  return null;
}

export function saveStoredProvider(next: Partial<StoredProviderConfig>): SafeProviderStatus {
  const existing = readStoredProvider();
  const provider: LlmProviderKind =
    next.provider === "gemini" || next.provider === "openai" || next.provider === "custom"
      ? next.provider
      : existing?.provider ?? "custom";

  const merged: StoredProviderConfig = {
    provider,
    baseUrl: (next.baseUrl ?? existing?.baseUrl ?? "https://api.openai.com/v1").trim(),
    // Keep existing key if user left apiKey blank when updating baseUrl/model
    apiKey:
      next.apiKey !== undefined && next.apiKey.trim() !== ""
        ? next.apiKey.trim()
        : existing?.apiKey ?? "",
    model: (next.model ?? existing?.model ?? "gpt-4o-mini").trim(),
    extraHeaders: next.extraHeaders ?? existing?.extraHeaders ?? {},
  };

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(PROVIDER_FILE, JSON.stringify(merged, null, 2), "utf8");
  return getSafeProviderStatus();
}

export function resolveActiveProvider(): {
  config: StoredProviderConfig | null;
  source: "saved" | "env" | "unconfigured";
} {
  const saved = readStoredProvider();
  if (saved && (saved.apiKey || saved.baseUrl.includes("localhost") || saved.baseUrl.includes("127.0.0.1"))) {
    return { config: saved, source: "saved" };
  }

  const envProvider = (process.env.LLM_PROVIDER || "").toLowerCase();

  if (envProvider === "custom" || process.env.CUSTOM_API_KEY || process.env.CUSTOM_API_BASE_URL) {
    const key = (process.env.CUSTOM_API_KEY || "").trim();
    const baseUrl = (process.env.CUSTOM_API_BASE_URL || "https://api.openai.com/v1").trim();
    if (key || baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1")) {
      return {
        config: {
          provider: "custom",
          baseUrl,
          apiKey: key,
          model: (process.env.CUSTOM_API_MODEL || "gpt-4o-mini").trim(),
          extraHeaders: parseHeaders(process.env.CUSTOM_API_HEADERS),
        },
        source: "env",
      };
    }
  }

  if (process.env.OPENAI_API_KEY) {
    return {
      config: {
        provider: "openai",
        baseUrl: "https://api.openai.com/v1",
        apiKey: process.env.OPENAI_API_KEY.trim(),
        model: (process.env.OPENAI_MODEL || "gpt-4o-mini").trim(),
      },
      source: "env",
    };
  }

  if (process.env.GEMINI_API_KEY) {
    return {
      config: {
        provider: "gemini",
        baseUrl: "https://generativelanguage.googleapis.com/v1beta",
        apiKey: process.env.GEMINI_API_KEY.trim(),
        model: (process.env.GEMINI_MODEL || "gemini-2.0-flash").trim(),
      },
      source: "env",
    };
  }

  return { config: saved, source: "unconfigured" };
}

export function getSafeProviderStatus(): SafeProviderStatus {
  const { config, source } = resolveActiveProvider();
  if (!config) {
    return {
      provider: "custom",
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      hasApiKey: false,
      keyPreview: null,
      extraHeaders: {},
      source: "unconfigured",
    };
  }
  return {
    provider: config.provider,
    baseUrl: config.baseUrl,
    model: config.model,
    hasApiKey: Boolean(config.apiKey),
    keyPreview: maskSecret(config.apiKey),
    extraHeaders: config.extraHeaders ?? {},
    source,
  };
}

export function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in model output");
  }
  return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
}

export function normalizeChatCompletionsUrl(baseUrl: string): string {
  const cleaned = baseUrl.trim().replace(/\/+$/, "");
  if (cleaned.endsWith("/chat/completions")) return cleaned;
  return `${cleaned}/chat/completions`;
}

export async function callConfiguredLlmJson(params: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}): Promise<{
  json: Record<string, unknown>;
  provider: LlmProviderKind;
  model: string;
  latencyMs: number;
}> {
  const { config } = resolveActiveProvider();
  if (!config) {
    throw new Error("NO_LLM_CONFIGURED");
  }

  const start = Date.now();

  if (config.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      config.model
    )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${params.systemPrompt}\n\n${params.userPrompt}` }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          maxOutputTokens: params.maxTokens ?? 512,
        },
      }),
    });
    if (!resp.ok) {
      throw new Error(`Gemini API HTTP ${resp.status}`);
    }
    const data = (await resp.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    return {
      json: extractJsonObject(text),
      provider: "gemini",
      model: config.model,
      latencyMs: Date.now() - start,
    };
  }

  // OpenAI or Custom OpenAI-compatible endpoint (OpenRouter, Groq, DeepSeek, Ollama, etc.)
  const url = normalizeChatCompletionsUrl(config.baseUrl);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(config.extraHeaders ?? {}),
  };
  if (config.apiKey) {
    headers["Authorization"] = `Bearer ${config.apiKey}`;
  }

  const resp = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: config.model,
      temperature: 0.2,
      max_tokens: params.maxTokens ?? 512,
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    throw new Error(`Custom API HTTP ${resp.status}: ${errText.slice(0, 140)}`);
  }

  const data = (await resp.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content ?? "";
  return {
    json: extractJsonObject(content),
    provider: config.provider,
    model: config.model,
    latencyMs: Date.now() - start,
  };
}
