"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

interface AdminOverview {
  metrics: {
    totalSites: number;
    publishedSites: number;
    totalUsers: number;
    generationFailures: number;
    totalGenerations: number;
  };
  templates: {
    id: string;
    name: string;
    category: string;
    variant: string;
    isActive: boolean;
    sitesCount: number;
  }[];
  tenantSites: {
    id: string;
    slug: string;
    businessName: string;
    ownerEmail: string;
    category: string;
    plan: string;
    isPublished: boolean;
  }[];
}

interface BackendHealth {
  url: string;
  docsUrl: string;
  reachable: boolean;
  status: string;
  service?: string;
  version?: string;
  latencyMs: number;
  error?: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [backendHealth, setBackendHealth] = useState<BackendHealth | null>(null);
  const [checkingBackend, setCheckingBackend] = useState(false);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const checkBackend = useCallback(async () => {
    setCheckingBackend(true);
    try {
      const res = await fetch("/api/v1/backend/health");
      setBackendHealth((await res.json()) as BackendHealth);
    } catch {
      setBackendHealth({
        url: "https://xenosites-ai.onrender.com",
        docsUrl: "https://xenosites-ai.onrender.com/docs",
        reachable: false,
        status: "unreachable",
        latencyMs: 0,
        error: "Failed to query backend health endpoint",
      });
    } finally {
      setCheckingBackend(false);
    }
  }, []);

  const loadAdmin = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/admin/overview");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) {
        setData((await res.json()) as AdminOverview);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAdmin();
    checkBackend();
  }, [loadAdmin, checkBackend]);

  async function toggleTemplate(id: string, isActive: boolean) {
    await fetch(`/api/v1/admin/templates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    await loadAdmin();
  }

  async function unpublishSite(id: string) {
    await fetch(`/api/v1/admin/sites/${id}/unpublish`, { method: "POST" });
    await loadAdmin();
  }

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Loading admin console...
        </p>
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-gutter-md bg-light-surface p-gutter-xl text-center">
        <span className="px-gutter-md py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md">
          403 Forbidden
        </span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          Administrator role required
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
          Your account has the owner role. Sign in with the seeded admin account
          (admin@xenosites.ai) to inspect platform operations.
        </p>
        <div className="flex items-center gap-gutter-md">
          <Link
            href="/dashboard"
            className="px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg"
          >
            Back to dashboard
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-gutter-md py-gutter-sm border border-light-outline-variant bg-light-surface-container-lowest rounded font-label text-label-lg"
          >
            Switch account
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      {/* Admin Sidebar */}
      <aside className="w-full lg:w-64 lg:min-h-screen bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant flex flex-col justify-between shrink-0">
        <div className="p-gutter-lg flex flex-col gap-gutter-xl">
          <Link href="/" className="flex items-center gap-gutter-sm">
            <div className="w-8 h-8 rounded bg-light-inverse-surface flex items-center justify-center text-light-inverse-on-surface">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                admin_panel_settings
              </span>
            </div>
            <span className="font-headline text-headline-sm text-light-on-surface">
              XenoSites Admin
            </span>
          </Link>

          <nav aria-label="Admin navigation" className="flex flex-col gap-gutter-xs">
            <a
              href="#overview"
              className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                monitoring
              </span>
              <span>Overview</span>
            </a>
            <a
              href="#templates"
              className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container-low font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                grid_view
              </span>
              <span>Templates ({data.templates.length})</span>
            </a>
            <a
              href="#sites"
              className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container-low font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                dns
              </span>
              <span>All sites</span>
            </a>
          </nav>
        </div>

        <div className="p-gutter-lg border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-light-inverse-surface text-light-inverse-on-surface flex items-center justify-center font-label text-label-md shrink-0">
              AR
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-md text-light-on-surface">Arif Rahman</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                admin@xenosites.ai
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              logout
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Platform operations
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Monitor template availability, generation health, and published tenant sites.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md">
              All systems operational
            </span>
            <button
              type="button"
              onClick={checkBackend}
              disabled={checkingBackend}
              title={backendHealth?.error || backendHealth?.url || "Check Render FastAPI backend"}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md border transition-colors ${
                backendHealth?.reachable
                  ? "bg-success-container text-on-success-container border-transparent"
                  : "bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant"
              }`}
            >
              {checkingBackend
                ? "Checking FastAPI..."
                : backendHealth?.reachable
                  ? `FastAPI connected (${backendHealth.latencyMs}ms)`
                  : "FastAPI sleeping / unreachable"}
            </button>
            <a
              href={backendHealth?.docsUrl || "https://xenosites-ai.onrender.com/docs"}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low"
            >
              API Docs
            </a>
          </div>
        </header>

        <main
          id="overview"
          className="p-gutter-md sm:p-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-xl"
        >
          {/* KPI Row */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Total tenant sites
              </span>
              <div className="flex items-baseline gap-gutter-sm">
                <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                  {data.metrics.totalSites}
                </p>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  across {data.metrics.totalUsers} users
                </span>
              </div>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Published live
              </span>
              <div className="flex items-baseline gap-gutter-sm">
                <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                  {data.metrics.publishedSites}
                </p>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  approved snapshots
                </span>
              </div>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Generation failures
              </span>
              <div className="flex items-baseline gap-gutter-sm">
                <p className="font-headline text-headline-lg text-light-error tabular-nums">
                  {data.metrics.generationFailures}
                </p>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  of {data.metrics.totalGenerations} total jobs
                </span>
              </div>
            </article>
          </section>

          {/* Templates Registry */}
          <section id="templates" className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Templates (15 variants)
            </h2>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md divide-y divide-light-outline-variant">
              {data.templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
                >
                  <div>
                    <p className="font-label text-label-lg text-light-on-surface">{tpl.name}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant capitalize">
                      Category: {tpl.category} · {tpl.variant} · Used by {tpl.sitesCount} site(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                        tpl.isActive
                          ? "bg-success-container text-on-success-container"
                          : "bg-light-surface-container text-light-on-surface-variant"
                      }`}
                    >
                      {tpl.isActive ? "Active" : "Inactive"}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleTemplate(tpl.id, tpl.isActive)}
                      className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low"
                    >
                      {tpl.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Tenant Sites Table */}
          <section id="sites" className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">Tenant sites</h2>
            <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Business
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Owner
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Plan
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Status
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
                      Moderation
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {data.tenantSites.map((site) => (
                    <tr key={site.id}>
                      <td className="px-gutter-md py-gutter-md font-label text-label-lg text-light-on-surface">
                        {site.businessName}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-light-on-surface-variant">
                        {site.ownerEmail}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant capitalize">
                        {site.plan}
                      </td>
                      <td className="px-gutter-md py-gutter-md">
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                            site.isPublished
                              ? "bg-success-container text-on-success-container"
                              : "bg-warning-container text-on-warning-container"
                          }`}
                        >
                          {site.isPublished ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td className="px-gutter-md py-gutter-md text-right">
                        {site.isPublished ? (
                          <button
                            type="button"
                            onClick={() => unpublishSite(site.id)}
                            className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant font-label text-label-md text-light-error hover:bg-light-error-container/40"
                          >
                            Unpublish
                          </button>
                        ) : (
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            Not live
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
