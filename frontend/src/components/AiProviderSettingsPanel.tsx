"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type ProviderKind = "custom" | "gemini" | "openai";

interface ProviderStatus {
  provider: ProviderKind;
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
  keyPreview: string | null;
  extraHeaders: Record<string, string>;
  source: "saved" | "env" | "unconfigured";
}

const PRESETS: { label: string; provider: ProviderKind; baseUrl: string; model: string }[] = [
  {
    label: "OpenRouter",
    provider: "custom",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "google/gemini-2.0-flash-001",
  },
  {
    label: "Groq",
    provider: "custom",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
  },
  {
    label: "DeepSeek",
    provider: "custom",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
  },
  {
    label: "Ollama (Local)",
    provider: "custom",
    baseUrl: "http://localhost:11434/v1",
    model: "llama3.2",
  },
  {
    label: "Gemini API",
    provider: "gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-2.0-flash",
  },
  {
    label: "OpenAI",
    provider: "openai",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
];

export function AiProviderSettingsPanel() {
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [provider, setProvider] = useState<ProviderKind>("custom");
  const [baseUrl, setBaseUrl] = useState("https://api.openai.com/v1");
  const [model, setModel] = useState("gpt-4o-mini");
  const [apiKey, setApiKey] = useState("");
  const [headersJson, setHeadersJson] = useState("");

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const loadConfig = useCallback(async () => {
    const res = await fetch("/api/v1/settings/ai-provider");
    if (!res.ok) return;
    const json = (await res.json()) as { config: ProviderStatus };
    setStatus(json.config);
    setProvider(json.config.provider);
    setBaseUrl(json.config.baseUrl);
    setModel(json.config.model);
    setHeadersJson(
      Object.keys(json.config.extraHeaders || {}).length > 0
        ? JSON.stringify(json.config.extraHeaders, null, 2)
        : ""
    );
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  function applyPreset(preset: (typeof PRESETS)[number]) {
    setProvider(preset.provider);
    setBaseUrl(preset.baseUrl);
    setModel(preset.model);
    setFeedback(null);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    let extraHeaders: Record<string, string> = {};
    if (headersJson.trim()) {
      try {
        extraHeaders = JSON.parse(headersJson) as Record<string, string>;
      } catch {
        setFeedback({ kind: "err", text: "Extra headers must be valid JSON (e.g. {\"X-Title\":\"XenoSites\"})." });
        setSaving(false);
        return;
      }
    }

    try {
      const res = await fetch("/api/v1/settings/ai-provider", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          baseUrl,
          model,
          apiKey: apiKey.trim() || undefined,
          extraHeaders,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ kind: "err", text: json.message || "Could not save provider config." });
        return;
      }
      setStatus(json.config);
      setApiKey("");
      setFeedback({
        kind: "ok",
        text: "Custom AI provider saved server-side. Secrets are never returned to the browser.",
      });
    } catch {
      setFeedback({ kind: "err", text: "Network error while saving settings." });
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    setFeedback(null);
    try {
      // Auto-save unsaved form inputs first so Test connection works in one click
      let extraHeaders: Record<string, string> = {};
      if (headersJson.trim()) {
        try {
          extraHeaders = JSON.parse(headersJson) as Record<string, string>;
        } catch {
          setFeedback({ kind: "err", text: "Extra headers must be valid JSON." });
          return;
        }
      }
      const saveRes = await fetch("/api/v1/settings/ai-provider", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          baseUrl,
          model,
          apiKey: apiKey.trim() || undefined,
          extraHeaders,
        }),
      });
      if (saveRes.ok) {
        const saved = await saveRes.json();
        setStatus(saved.config);
        setApiKey("");
      }

      const res = await fetch("/api/v1/settings/ai-provider", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ kind: "err", text: json.message || "Connection test failed." });
        return;
      }
      setFeedback({
        kind: "ok",
        text: `Connected to ${json.provider} (${json.model}) in ${json.latencyMs}ms.`,
      });
    } catch {
      setFeedback({ kind: "err", text: "Network error while testing connection." });
    } finally {
      setTesting(false);
    }
  }

  return (
    <section className="flex flex-col gap-gutter-lg max-w-3xl">
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Custom AI API Provider
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Connect any OpenAI-compatible custom endpoint (OpenRouter, Groq, DeepSeek, Ollama, LM
              Studio, or your own proxy), plus Gemini or OpenAI. Keys are stored server-side only.
            </p>
          </div>
          {status && (
            <span
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md shrink-0 ${
                status.source !== "unconfigured"
                  ? "bg-success-container text-on-success-container"
                  : "bg-warning-container text-on-warning-container"
              }`}
            >
              {status.source === "unconfigured"
                ? "Local fallback active"
                : `Active (${status.provider} · ${status.source})`}
            </span>
          )}
        </div>

        {/* Quick Presets */}
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Quick presets
          </span>
          <div className="flex flex-wrap gap-gutter-xs">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-md text-light-on-surface hover:border-light-primary"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div
            role={feedback.kind === "err" ? "alert" : "status"}
            className={`p-gutter-md rounded-md font-label text-label-md ${
              feedback.kind === "err"
                ? "bg-light-error-container text-light-on-error-container"
                : "bg-success-container text-on-success-container"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="ai-provider" className="font-label text-label-md text-light-on-surface">
                Provider type
              </label>
              <select
                id="ai-provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value as ProviderKind)}
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
              >
                <option value="custom">Custom API (OpenAI-compatible)</option>
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="ai-model" className="font-label text-label-md text-light-on-surface">
                Model name *
              </label>
              <input
                id="ai-model"
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. gpt-4o-mini, llama-3.3-70b-versatile"
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-mono-sm"
              />
            </div>
          </div>

          {provider === "custom" && (
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="ai-base-url" className="font-label text-label-md text-light-on-surface">
                Custom API Base URL *
              </label>
              <input
                id="ai-base-url"
                type="url"
                required
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://openrouter.ai/api/v1"
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-mono-sm"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Calls <code>/chat/completions</code> automatically (or paste the full endpoint URL).
              </span>
            </div>
          )}

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="ai-key" className="font-label text-label-md text-light-on-surface">
              API Key{" "}
              {status?.keyPreview && (
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  (saved: {status.keyPreview})
                </span>
              )}
            </label>
            <input
              id="ai-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                status?.hasApiKey
                  ? "Leave blank to keep existing key, or paste a new key"
                  : "Paste your API key (leave empty for local Ollama)"
              }
              className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-mono-sm"
            />
          </div>

          {provider === "custom" && (
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="ai-headers" className="font-label text-label-md text-light-on-surface">
                Optional extra HTTP headers (JSON)
              </label>
              <textarea
                id="ai-headers"
                rows={2}
                value={headersJson}
                onChange={(e) => setHeadersJson(e.target.value)}
                placeholder='{"HTTP-Referer": "http://localhost:3000", "X-Title": "XenoSites AI"}'
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-mono text-mono-sm"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                save
              </span>
              <span>{saving ? "Saving..." : "Save provider"}</span>
            </button>

            <button
              type="button"
              disabled={testing}
              onClick={handleTest}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-label-lg hover:bg-light-surface-container-low disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                bolt
              </span>
              <span>{testing ? "Testing..." : "Test connection"}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
