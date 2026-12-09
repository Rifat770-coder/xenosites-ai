"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Business, PLAN_CATALOG, PlanTier, Subscription, Website, WebsiteVersion } from "@/lib/types";

interface PublishPayload {
  website: Website;
  business: Business;
  latestVersion: WebsiteVersion | null;
  versions: WebsiteVersion[];
  subscription: Subscription | null;
}

export default function PublishPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const siteId = params.id;

  const [data, setData] = useState<PublishPayload | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanTier>("professional");
  const [slug, setSlug] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successUrl, setSuccessUrl] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/websites/${siteId}`);
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        setError("Website not found.");
        return;
      }
      const json = (await res.json()) as PublishPayload;
      setData(json);
      setSlug(json.website.slug);
      if (json.subscription) {
        setSelectedPlan(json.subscription.plan);
      }
    } finally {
      setLoading(false);
    }
  }, [router, siteId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleTestCheckout() {
    if (!data) return;
    setBusy(true);
    setError(null);
    try {
      const cRes = await fetch("/api/v1/subscriptions/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: selectedPlan, businessId: data.business.id }),
      });
      const cJson = await cRes.json();
      if (!cRes.ok) {
        setError(cJson.message || "Could not start test checkout.");
        return;
      }
      const tRes = await fetch("/api/v1/subscriptions/test-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscriptionId: cJson.subscription.id,
          action: "complete",
        }),
      });
      if (!tRes.ok) {
        setError("Could not complete test checkout.");
        return;
      }
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    if (!data) return;
    setBusy(true);
    setError(null);
    try {
      const approved = data.versions.find((v) => v.status === "approved");
      const res = await fetch(`/api/v1/websites/${siteId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          versionId: approved?.id,
          slug,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message || "Publishing failed.");
        return;
      }
      setSuccessUrl(json.publishedUrl);
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Loading publish checklist...
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-gutter-md bg-light-surface">
        <p className="font-body text-body-lg text-light-error">{error || "Not found"}</p>
        <Link href="/dashboard" className="text-light-primary underline font-label text-label-lg">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const approvedVersion = data.versions.find((v) => v.status === "approved");
  const hasZeroBlocking = (approvedVersion?.validationResult.blockingCount ?? 1) === 0;
  const hasActiveSub = data.subscription?.status === "active";

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      {/* Contextual Top Bar */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-xl py-gutter-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <Link
              href={`/editor/${siteId}`}
              className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Back to editor</span>
            </Link>
            <span className="text-light-outline-variant">/</span>
            <span className="font-headline text-headline-sm text-light-on-surface">
              {data.business.name}
            </span>
          </div>

          <nav aria-label="Setup steps" className="flex items-center gap-gutter-xs flex-wrap">
            {["1. Business", "2. Analysis", "3. Template", "4. Customize"].map((s) => (
              <span
                key={s}
                className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md"
              >
                {s}
              </span>
            ))}
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md">
              5. Publish
            </span>
          </nav>

          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
            TEST MODE: no real payment
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Column: Plan Selection */}
        <section className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-primary">
              Step 5 of 5 · Plan &amp; publish
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Choose a plan to go live
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              TEST MODE is active. Selecting a plan simulates server-side checkout without
              collecting card data.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container font-body text-body-md"
            >
              {error}
            </div>
          )}

          {successUrl && (
            <div
              role="status"
              className="p-gutter-lg rounded-md bg-success-container text-on-success-container flex flex-wrap items-center justify-between gap-gutter-md"
            >
              <div>
                <p className="font-headline text-headline-sm">Website published live!</p>
                <p className="font-mono text-mono-sm">{successUrl}</p>
              </div>
              <Link
                href={successUrl}
                className="px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg"
              >
                Open live site →
              </Link>
            </div>
          )}

          <div className="flex flex-col gap-gutter-md">
            {(["basic", "professional", "premium"] as PlanTier[]).map((tier) => {
              const p = PLAN_CATALOG[tier];
              const isSelected = selectedPlan === tier;
              return (
                <label
                  key={tier}
                  className={`bg-light-surface-container-lowest rounded-md p-gutter-lg flex items-center justify-between gap-gutter-md cursor-pointer ${
                    isSelected
                      ? "border-2 border-light-primary"
                      : "border border-light-outline-variant hover:border-light-primary"
                  }`}
                >
                  <div className="flex items-center gap-gutter-md">
                    <input
                      type="radio"
                      name="plan"
                      value={tier}
                      checked={isSelected}
                      onChange={() => setSelectedPlan(tier)}
                      className="text-light-primary focus:ring-light-primary"
                    />
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-headline text-headline-sm text-light-on-surface">
                          {p.name}
                        </span>
                        {p.popular && (
                          <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                            Recommended
                          </span>
                        )}
                      </div>
                      <span className="font-body text-body-md text-light-on-surface-variant">
                        {p.description}
                      </span>
                    </div>
                  </div>
                  <span className="font-headline text-headline-md text-light-on-surface tabular-nums shrink-0">
                    ${p.priceUsd}/mo
                  </span>
                </label>
              );
            })}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleTestCheckout}
            className="self-start inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-label-lg hover:bg-light-surface-container-low disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              credit_score
            </span>
            <span>
              {busy
                ? "Processing test checkout..."
                : `Activate ${PLAN_CATALOG[selectedPlan].name} in TEST MODE ($${PLAN_CATALOG[selectedPlan].priceUsd}/mo)`}
            </span>
          </button>
        </section>

        {/* Right Column: Publish Readiness & Domain */}
        <aside className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Ready to publish?
          </h2>

          <ul className="flex flex-col gap-gutter-sm">
            <li className="flex items-center gap-gutter-sm font-body text-body-md">
              <span
                className={`material-symbols-outlined text-title-md ${
                  approvedVersion ? "text-success" : "text-warning"
                }`}
                aria-hidden="true"
              >
                {approvedVersion ? "check_circle" : "pending"}
              </span>
              <span>
                {approvedVersion
                  ? `Revision ${approvedVersion.revision} approved by owner`
                  : "Pending: approve a draft revision in the editor"}
              </span>
            </li>

            <li className="flex items-center gap-gutter-sm font-body text-body-md">
              <span
                className={`material-symbols-outlined text-title-md ${
                  hasZeroBlocking ? "text-success" : "text-light-error"
                }`}
                aria-hidden="true"
              >
                {hasZeroBlocking ? "check_circle" : "error"}
              </span>
              <span>
                {hasZeroBlocking
                  ? "No blocking quality issues"
                  : "Resolve blocking issues in editor"}
              </span>
            </li>

            <li className="flex items-center gap-gutter-sm font-body text-body-md">
              <span
                className={`material-symbols-outlined text-title-md ${
                  hasActiveSub ? "text-success" : "text-warning"
                }`}
                aria-hidden="true"
              >
                {hasActiveSub ? "check_circle" : "pending"}
              </span>
              <span>
                {hasActiveSub
                  ? `Active TEST MODE plan (${PLAN_CATALOG[data.subscription!.plan].name})`
                  : "Pending: activate a test plan on the left"}
              </span>
            </li>
          </ul>

          <div className="flex flex-col gap-gutter-xs pt-gutter-md border-t border-light-outline-variant">
            <label htmlFor="slug-input" className="font-label text-label-md text-light-on-surface">
              Your public web address
            </label>
            <div className="flex items-center border border-light-outline-variant rounded bg-light-surface-container-low overflow-hidden">
              <span className="px-gutter-sm font-mono text-mono-sm text-light-on-surface-variant">
                /s/
              </span>
              <input
                id="slug-input"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="flex-1 border-0 bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface px-gutter-sm py-gutter-sm focus:ring-0"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={busy || !approvedVersion || !hasActiveSub}
            onClick={handlePublish}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md bg-light-primary text-light-on-primary rounded font-label text-label-lg hover:bg-light-primary-container disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              rocket_launch
            </span>
            <span>{busy ? "Publishing..." : `Publish ${data.business.name}`}</span>
          </button>

          <Link
            href="/dashboard"
            className="text-center font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            Return to dashboard
          </Link>
        </aside>
      </main>
    </div>
  );
}
