export const DEFAULT_BACKEND_API_URL = "https://xenosites-ai.onrender.com";

export function getBackendBaseUrl(): string {
  const raw =
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_API_URL ||
    DEFAULT_BACKEND_API_URL;
  return raw.replace(/\/+$/, "");
}

export interface BackendHealthStatus {
  url: string;
  docsUrl: string;
  reachable: boolean;
  status: string;
  service?: string;
  version?: string;
  latencyMs: number;
  error?: string;
}

export async function checkBackendHealth(timeoutMs = 8000): Promise<BackendHealthStatus> {
  const url = getBackendBaseUrl();
  const docsUrl = `${url}/docs`;
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${url}/health`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    const latencyMs = Date.now() - startedAt;

    if (!res.ok) {
      return {
        url,
        docsUrl,
        reachable: false,
        status: `http_${res.status}`,
        latencyMs,
        error: `Backend responded with HTTP ${res.status}`,
      };
    }

    const data = (await res.json()) as {
      status?: string;
      service?: string;
      version?: string;
    };

    return {
      url,
      docsUrl,
      reachable: data.status === "ok",
      status: data.status || "ok",
      service: data.service,
      version: data.version,
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const message =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Request timed out (backend may be waking up from cold start)"
          : err.message
        : "Unable to reach backend";

    return {
      url,
      docsUrl,
      reachable: false,
      status: "unreachable",
      latencyMs,
      error: message,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function backendFetch(
  path: string,
  init: RequestInit & { accessToken?: string } = {}
): Promise<Response> {
  const baseUrl = getBackendBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const { accessToken, headers, ...rest } = init;

  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has("Accept")) {
    mergedHeaders.set("Accept", "application/json");
  }
  if (accessToken && !mergedHeaders.has("Authorization")) {
    mergedHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  return fetch(`${baseUrl}${normalizedPath}`, {
    ...rest,
    headers: mergedHeaders,
    cache: "no-store",
  });
}

export interface RemotePublishedSnapshot {
  slug: string;
  layoutStyle: "editorial" | "grid" | "cards";
  config: import("./types").SiteConfig;
}

function getSnapshotSecret(): string {
  return (process.env.REVALIDATE_SECRET || "replace-me").trim();
}

export async function syncPublishedSnapshot(
  slug: string,
  config: import("./types").SiteConfig,
  layoutStyle: "editorial" | "grid" | "cards" = "editorial"
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await backendFetch(`/api/v1/public-snapshots/${encodeURIComponent(slug)}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Snapshot-Secret": getSnapshotSecret(),
      },
      body: JSON.stringify({ config, layoutStyle }),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPublishedSnapshot(
  slug: string
): Promise<RemotePublishedSnapshot | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await backendFetch(`/api/v1/public-snapshots/${encodeURIComponent(slug)}`, {
      method: "GET",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as RemotePublishedSnapshot;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function deletePublishedSnapshot(slug: string): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    await backendFetch(`/api/v1/public-snapshots/${encodeURIComponent(slug)}`, {
      method: "DELETE",
      headers: { "X-Snapshot-Secret": getSnapshotSecret() },
      signal: controller.signal,
    });
  } catch {
    // Non-fatal if backend is unreachable
  } finally {
    clearTimeout(timer);
  }
}
