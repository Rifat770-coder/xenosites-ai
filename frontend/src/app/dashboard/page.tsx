"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Enquiry, PLAN_CATALOG, PlanTier, TemplateDefinition } from "@/lib/types";
import { AiProviderSettingsPanel } from "@/components/AiProviderSettingsPanel";

interface DashboardSite {
  id: string;
  slug: string;
  businessName: string;
  category: string;
  templateName: string;
  isPublished: boolean;
  latestRevision: number;
  latestStatus: string;
  publishedRevision: number | null;
  blockingCount: number;
  firstBlockingMessage: string | null;
  updatedAt: string;
}

interface DashboardData {
  user: { id: string; name: string; email: string; role: string };
  subscription: { id: string; plan: PlanTier; status: string; periodEnd: string } | null;
  plan: { name: string; maxSites: number; maxGenerationsPerMonth: number } | null;
  usage: {
    publishedSites: number;
    maxSites: number;
    generationsUsed: number;
    maxGenerations: number;
    unreadEnquiries: number;
  };
  websites: DashboardSite[];
  enquiries: Enquiry[];
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [templates, setTemplates] = useState<TemplateDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<
    "websites" | "enquiries" | "templates" | "billing" | "settings"
  >("websites");
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/dashboard");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        setError("Failed to load workspace.");
        return;
      }
      const json = (await res.json()) as DashboardData;
      setData(json);

      const tplRes = await fetch("/api/v1/templates");
      if (tplRes.ok) {
        const tplJson = (await tplRes.json()) as { templates: TemplateDefinition[] };
        setTemplates(tplJson.templates);
      }
    } catch {
      setError("Network error while loading dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleUnpublish(siteId: string) {
    setBusyId(siteId);
    try {
      const res = await fetch(`/api/v1/websites/${siteId}/unpublish`, { method: "POST" });
      if (res.ok) {
        setToast("Site unpublished. Version history and drafts were preserved.");
        await loadDashboard();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkReplied(enquiryId: string) {
    setBusyId(enquiryId);
    try {
      const res = await fetch(`/api/v1/enquiries/${enquiryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "replied" }),
      });
      if (res.ok) {
        setToast("Enquiry marked as replied.");
        await loadDashboard();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleTestUpgrade(plan: PlanTier) {
    setBusyId(plan);
    try {
      const checkoutRes = await fetch("/api/v1/subscriptions/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok) {
        setToast(checkoutData.message || "Checkout failed.");
        return;
      }
      const completeRes = await fetch("/api/v1/subscriptions/test-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscriptionId: checkoutData.subscription.id,
          action: "complete",
        }),
      });
      if (completeRes.ok) {
        setToast(`TEST MODE: ${PLAN_CATALOG[plan].name} plan activated.`);
        await loadDashboard();
      }
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Loading workspace...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-gutter-md bg-light-surface p-gutter-xl">
        <p className="font-body text-body-lg text-light-error">{error || "Unable to load"}</p>
        <Link
          href="/login"
          className="px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  const filteredSites = data.websites.filter((s) => {
    const matchesStatus =
      filter === "all" ||
      (filter === "published" && s.isPublished) ||
      (filter === "draft" && !s.isPublished);
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      s.businessName.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.slug.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const initials = data.user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const genPct = Math.min(
    100,
    Math.round((data.usage.generationsUsed / Math.max(1, data.usage.maxGenerations)) * 100)
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      {/* Persistent App Navigation Rail */}
      <aside className="w-full lg:w-64 lg:min-h-screen bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant flex flex-col justify-between shrink-0">
        <div className="p-gutter-lg flex flex-col gap-gutter-xl">
          <Link href="/" className="flex items-center gap-gutter-sm rounded">
            <div className="w-8 h-8 rounded bg-light-primary flex items-center justify-center text-light-on-primary">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                deployed_code
              </span>
            </div>
            <span className="font-headline text-headline-sm text-light-on-surface">
              XenoSites AI
            </span>
          </Link>

          <nav aria-label="Workspace navigation" className="flex flex-col gap-gutter-xs">
            <button
              type="button"
              onClick={() => setActiveNav("websites")}
              className={`flex items-center justify-between px-gutter-md py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ${
                activeNav === "websites"
                  ? "bg-light-secondary-container text-light-on-secondary-container"
                  : "text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
              }`}
            >
              <span className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  web
                </span>
                <span>Websites</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveNav("enquiries")}
              className={`flex items-center justify-between px-gutter-md py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ${
                activeNav === "enquiries"
                  ? "bg-light-secondary-container text-light-on-secondary-container"
                  : "text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
              }`}
            >
              <span className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  inbox
                </span>
                <span>Enquiries</span>
              </span>
              {data.usage.unreadEnquiries > 0 && (
                <span className="inline-flex items-center justify-center min-w-6 px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md tabular-nums">
                  {data.usage.unreadEnquiries}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveNav("templates")}
              className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ${
                activeNav === "templates"
                  ? "bg-light-secondary-container text-light-on-secondary-container"
                  : "text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                grid_view
              </span>
              <span>Templates (15)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveNav("billing")}
              className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ${
                activeNav === "billing"
                  ? "bg-light-secondary-container text-light-on-secondary-container"
                  : "text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                credit_card
              </span>
              <span>Plan &amp; billing</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveNav("settings")}
              className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ${
                activeNav === "settings"
                  ? "bg-light-secondary-container text-light-on-secondary-container"
                  : "text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                tune
              </span>
              <span>AI provider</span>
            </button>

            {data.user.role === "admin" && (
              <Link
                href="/admin"
                className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  admin_panel_settings
                </span>
                <span>Admin console</span>
              </Link>
            )}
          </nav>
        </div>

        {/* Workspace Plan & Owner Footer */}
        <div className="p-gutter-lg border-t border-light-outline-variant flex flex-col gap-gutter-md">
          <div className="bg-light-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface">
                {data.plan?.name ?? "Free Draft"}
              </span>
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                Test mode
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-light-surface-container-highest overflow-hidden">
              <div
                className="h-full bg-light-primary rounded-full"
                style={{ width: `${genPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                {data.usage.generationsUsed} of {data.usage.maxGenerations} generations
              </span>
              <button
                type="button"
                onClick={() => setActiveNav("billing")}
                className="font-label text-label-md text-light-primary hover:underline"
              >
                Upgrade
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-label text-label-md shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex flex-col">
                <span className="font-label text-label-md text-light-on-surface truncate">
                  {data.user.name}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {data.user.email}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                logout
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              {activeNav === "websites" && "My websites"}
              {activeNav === "enquiries" && "Visitor enquiries"}
              {activeNav === "templates" && "Template catalog"}
              {activeNav === "billing" && "Plan & billing (TEST MODE)"}
              {activeNav === "settings" && "AI provider settings"}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Manage live business sites, review AI-generated drafts, and respond to visitor
              enquiries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            {activeNav === "websites" && (
              <label className="relative flex items-center">
                <span className="sr-only">Search websites</span>
                <span
                  className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search sites..."
                  className="pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-low border border-light-outline-variant rounded font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary w-56"
                />
              </label>
            )}

            <Link
              href="/wizard/new"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add
              </span>
              <span>New website</span>
            </Link>
          </div>
        </header>

        <main className="p-gutter-md sm:p-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-xl">
          {toast && (
            <div
              role="status"
              className="bg-success-container text-on-success-container px-gutter-md py-gutter-sm rounded-md flex items-center justify-between gap-gutter-md font-label text-label-md"
            >
              <span>{toast}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="underline font-label text-label-md"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* KPI Summary Row */}
          {activeNav === "websites" && (
            <>
              <section
                aria-label="Workspace overview"
                className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch"
              >
                <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
                  <header className="flex items-center justify-between gap-gutter-sm">
                    <h2 className="font-label text-label-md text-light-on-surface-variant">
                      Published sites
                    </h2>
                    <span
                      className="material-symbols-outlined text-title-md text-light-primary"
                      aria-hidden="true"
                    >
                      language
                    </span>
                  </header>
                  <div className="flex items-baseline gap-gutter-sm">
                    <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                      {data.usage.publishedSites}
                    </p>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      of {data.usage.maxSites} plan slots active
                    </span>
                  </div>
                </article>

                <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
                  <header className="flex items-center justify-between gap-gutter-sm">
                    <h2 className="font-label text-label-md text-light-on-surface-variant">
                      Monthly AI generations
                    </h2>
                    <span
                      className="material-symbols-outlined text-title-md text-light-primary"
                      aria-hidden="true"
                    >
                      auto_awesome
                    </span>
                  </header>
                  <div className="flex items-baseline gap-gutter-sm">
                    <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                      {data.usage.generationsUsed} / {data.usage.maxGenerations}
                    </p>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      current billing month
                    </span>
                  </div>
                </article>

                <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm">
                  <header className="flex items-center justify-between gap-gutter-sm">
                    <h2 className="font-label text-label-md text-light-on-surface-variant">
                      Unread enquiries
                    </h2>
                    <span
                      className="material-symbols-outlined text-title-md text-light-primary"
                      aria-hidden="true"
                    >
                      mail
                    </span>
                  </header>
                  <div className="flex items-baseline gap-gutter-sm">
                    <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                      {data.usage.unreadEnquiries}
                    </p>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      across {data.usage.publishedSites} live site(s)
                    </span>
                  </div>
                </article>
              </section>

              {/* Websites Section */}
              <section aria-label="Your websites" className="flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                  <h2 className="font-headline text-headline-md text-light-on-surface">Sites</h2>
                  <div
                    role="tablist"
                    aria-label="Filter websites by status"
                    className="inline-flex items-center gap-gutter-xs bg-light-surface-container-low p-gutter-xs rounded border border-light-outline-variant"
                  >
                    {(
                      [
                        ["all", `All (${data.websites.length})`],
                        [
                          "published",
                          `Published (${data.websites.filter((w) => w.isPublished).length})`,
                        ],
                        ["draft", `Drafts (${data.websites.filter((w) => !w.isPublished).length})`],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={filter === key}
                        onClick={() => setFilter(key)}
                        className={`px-gutter-md py-gutter-xs rounded font-label text-label-md ${
                          filter === key
                            ? "bg-light-surface-container-lowest text-light-on-surface shadow-sm"
                            : "text-light-on-surface-variant hover:text-light-on-surface"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
                  {filteredSites.map((site) => (
                    <article
                      key={site.id}
                      className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md"
                    >
                      <header className="flex items-start justify-between gap-gutter-md">
                        <div className="flex flex-col gap-gutter-xs">
                          <h3 className="font-headline text-headline-sm text-light-on-surface">
                            {site.businessName}
                          </h3>
                          {site.isPublished ? (
                            <Link
                              href={`/s/${site.slug}`}
                              className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-primary hover:underline"
                            >
                              <span>/s/{site.slug}</span>
                              <span
                                className="material-symbols-outlined text-body-md"
                                aria-hidden="true"
                              >
                                open_in_new
                              </span>
                            </Link>
                          ) : (
                            <p className="font-mono text-mono-sm text-light-on-surface-variant">
                              /s/{site.slug} (not published)
                            </p>
                          )}
                        </div>

                        <span
                          className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-md shrink-0 ${
                            site.isPublished
                              ? "bg-success-container text-on-success-container"
                              : "bg-warning-container text-on-warning-container"
                          }`}
                        >
                          {site.isPublished ? "Published" : `Draft v${site.latestRevision}`}
                        </span>
                      </header>

                      <div className="flex flex-col gap-gutter-xs">
                        {site.blockingCount > 0 ? (
                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md">
                              {site.blockingCount} blocking issue{site.blockingCount > 1 ? "s" : ""}
                            </span>
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                              {site.firstBlockingMessage}
                            </span>
                          </div>
                        ) : (
                          <p className="font-body text-body-md text-light-on-surface">
                            {site.isPublished
                              ? `Live: revision ${site.publishedRevision}${
                                  site.latestRevision > (site.publishedRevision ?? 0)
                                    ? ` · Draft in progress: revision ${site.latestRevision}`
                                    : " · All quality checks passed"
                                }`
                              : `Draft revision ${site.latestRevision} · Ready to approve & publish`}
                          </p>
                        )}
                        <p className="font-body text-body-sm text-light-on-surface-variant capitalize">
                          {site.category} · {site.templateName} template
                        </p>
                      </div>

                      <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
                        <div className="flex flex-wrap items-center gap-gutter-sm">
                          <Link
                            href={`/editor/${site.id}`}
                            className="inline-flex items-center justify-center px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg hover:bg-light-primary-container"
                          >
                            {site.blockingCount > 0
                              ? "Fix & inspect"
                              : site.isPublished
                                ? "Edit draft"
                                : "Open editor"}
                          </Link>

                          {site.isPublished ? (
                            <Link
                              href={`/s/${site.slug}`}
                              className="inline-flex items-center justify-center px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-label-lg hover:bg-light-surface-container-low"
                            >
                              View site
                            </Link>
                          ) : (
                            <Link
                              href={`/publish/${site.id}`}
                              className="inline-flex items-center justify-center px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-label-lg hover:bg-light-surface-container-low"
                            >
                              Plan &amp; publish
                            </Link>
                          )}

                          {site.isPublished && (
                            <button
                              type="button"
                              disabled={busyId === site.id}
                              onClick={() => handleUnpublish(site.id)}
                              className="inline-flex items-center justify-center px-gutter-md py-gutter-sm bg-transparent text-light-error rounded font-label text-label-lg hover:bg-light-error-container/30"
                            >
                              Unpublish
                            </button>
                          )}
                        </div>
                      </footer>
                    </article>
                  ))}

                  {/* Quick Create Card */}
                  <Link
                    href="/wizard/new"
                    className="h-full min-h-[200px] bg-light-surface-container-low border border-dashed border-light-outline rounded-md p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-sm transition-colors duration-state-change hover:border-light-primary hover:bg-light-surface-container"
                  >
                    <div className="w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        add
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface">
                      Create another website
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant max-w-xs">
                      Start the 5-step guided intake to classify your business, pick a template, and
                      generate a fact-checked site.
                    </p>
                  </Link>
                </div>
              </section>

              {/* Recent Enquiries Table */}
              <section aria-label="Recent enquiries" className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-md">
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    Recent enquiries
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveNav("enquiries")}
                    className="font-label text-label-lg text-light-primary hover:underline"
                  >
                    View all enquiries
                  </button>
                </div>

                <EnquiriesTable
                  enquiries={data.enquiries.slice(0, 5)}
                  busyId={busyId}
                  onMarkReplied={handleMarkReplied}
                />
              </section>
            </>
          )}

          {/* Enquiries Tab */}
          {activeNav === "enquiries" && (
            <section className="flex flex-col gap-gutter-md">
              <EnquiriesTable
                enquiries={data.enquiries}
                busyId={busyId}
                onMarkReplied={handleMarkReplied}
              />
            </section>
          )}

          {/* Templates Catalog Tab */}
          {activeNav === "templates" && (
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
              {templates.map((tpl) => (
                <article
                  key={tpl.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <img
                      src={tpl.previewImage}
                      alt={tpl.name}
                      className="w-full h-40 object-cover"
                    />
                    <div className="p-gutter-lg flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-sm uppercase text-light-primary">
                          {tpl.category}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          v{tpl.version}
                        </span>
                      </div>
                      <h3 className="font-headline text-headline-sm text-light-on-surface">
                        {tpl.name}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {tpl.summary}
                      </p>
                    </div>
                  </div>
                  <div className="px-gutter-lg pb-gutter-lg pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      {tpl.badgeText}
                    </span>
                    <Link
                      href="/wizard/new"
                      className="font-label text-label-md text-light-primary hover:underline"
                    >
                      Use template →
                    </Link>
                  </div>
                </article>
              ))}
            </section>
          )}

          {/* Billing Tab (TEST MODE) */}
          {activeNav === "billing" && (
            <section className="flex flex-col gap-gutter-lg">
              <div className="bg-warning-container text-on-warning-container px-gutter-lg py-gutter-md rounded-md font-label text-label-lg">
                TEST MODE: No real payments or card details are collected. Switching plans simulates
                server-side subscription activation with event deduplication.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
                {(["basic", "professional", "premium"] as PlanTier[]).map((tier) => {
                  const p = PLAN_CATALOG[tier];
                  const isCurrent = data.subscription?.plan === tier;
                  return (
                    <article
                      key={tier}
                      className={`bg-light-surface-container-lowest rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-lg ${
                        isCurrent
                          ? "border-2 border-light-primary"
                          : "border border-light-outline-variant"
                      }`}
                    >
                      <div className="flex flex-col gap-gutter-sm">
                        <div className="flex items-center justify-between">
                          <h3 className="font-headline text-headline-sm text-light-on-surface">
                            {p.name}
                          </h3>
                          {isCurrent && (
                            <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md">
                              Active (Test)
                            </span>
                          )}
                        </div>
                        <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                          ${p.priceUsd}
                          <span className="font-body text-body-md text-light-on-surface-variant">
                            /mo
                          </span>
                        </p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {p.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isCurrent || busyId === tier}
                        onClick={() => handleTestUpgrade(tier)}
                        className="w-full px-gutter-md py-gutter-sm rounded font-label text-label-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-50"
                      >
                        {isCurrent
                          ? "Current active plan"
                          : busyId === tier
                            ? "Activating..."
                            : `Activate ${p.name} (Test)`}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
          {/* Settings Tab (Custom AI Provider) */}
          {activeNav === "settings" && <AiProviderSettingsPanel />}
        </main>
      </div>
    </div>
  );
}

function EnquiriesTable({
  enquiries,
  busyId,
  onMarkReplied,
}: {
  enquiries: Enquiry[];
  busyId: string | null;
  onMarkReplied: (id: string) => void;
}) {
  if (enquiries.length === 0) {
    return (
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center">
        <p className="font-body text-body-md text-light-on-surface-variant">
          No visitor enquiries yet. Publish a site and submit a test enquiry from its public page.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
              Visitor
            </th>
            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
              Site
            </th>
            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
              Message
            </th>
            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
              Contact
            </th>
            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {enquiries.map((e) => (
            <tr
              key={e.id}
              className="transition-colors duration-state-change hover:bg-light-surface-container-low"
            >
              <td className="px-gutter-md py-gutter-md font-label text-label-lg text-light-on-surface">
                {e.visitorName}
              </td>
              <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant">
                {e.businessName}
              </td>
              <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant max-w-md">
                {e.message}
              </td>
              <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-light-on-surface-variant">
                {e.contact}
              </td>
              <td className="px-gutter-md py-gutter-md text-right">
                {e.status === "replied" ? (
                  <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-md">
                    Replied
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === e.id}
                    onClick={() => onMarkReplied(e.id)}
                    className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low"
                  >
                    Mark replied
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
