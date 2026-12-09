"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Business,
  SiteConfig,
  TemplateDefinition,
  ValidationIssue,
  ValidationResult,
  Website,
  WebsiteVersion,
} from "@/lib/types";
import { PublicSiteRenderer } from "@/components/PublicSiteRenderer";

interface EditorPayload {
  website: Website;
  business: Business;
  template: TemplateDefinition;
  versions: WebsiteVersion[];
  latestVersion: WebsiteVersion | null;
}

export default function EditorPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const siteId = params.id;

  const [payload, setPayload] = useState<EditorPayload | null>(null);
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [activeSection, setActiveSection] = useState<
    "hero" | "about" | "items" | "contact" | "media" | "palette" | "history"
  >("hero");
  const [uploadAlt, setUploadAlt] = useState("");
  const [uploadRights, setUploadRights] = useState(true);
  const [uploadTarget, setUploadTarget] = useState<"hero" | "gallery">("hero");
  const [uploading, setUploading] = useState(false);
  const [rollingBackId, setRollingBackId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [approving, setApproving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSite = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/websites/${siteId}`);
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.status === 404) {
        setError("Website not found or you do not have access to it.");
        return;
      }
      const data = (await res.json()) as EditorPayload;
      setPayload(data);
      if (data.latestVersion) {
        setConfig(data.latestVersion.config);
        setValidation(data.latestVersion.validationResult);
      }
    } catch {
      setError("Network error while loading editor.");
    } finally {
      setLoading(false);
    }
  }, [router, siteId]);

  useEffect(() => {
    loadSite();
  }, [loadSite]);

  async function saveDraftRevision(nextConfig: SiteConfig, statusMsg?: string) {
    if (!payload) return null;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/v1/websites/${siteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedRevision: payload.latestVersion?.revision ?? 0,
          config: nextConfig,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to save draft.");
        return null;
      }
      await loadSite();
      setMessage(
        statusMsg || `Saved immutable draft revision ${data.version?.revision ?? ""}.`
      );
      return data.version as WebsiteVersion;
    } catch {
      setError("Network error while saving draft.");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleAutoFix(issue: ValidationIssue) {
    if (!config || !issue.autoFixValue) return;
    let updated: SiteConfig = { ...config };
    if (issue.path === "contact.phone") {
      updated = { ...updated, contact: { ...updated.contact, phone: issue.autoFixValue } };
    } else if (issue.path === "contact.address") {
      updated = { ...updated, contact: { ...updated.contact, address: issue.autoFixValue } };
    } else if (issue.path === "contact.hours") {
      updated = { ...updated, contact: { ...updated.contact, hours: issue.autoFixValue } };
    } else if (issue.path === "hero.ctaHref") {
      updated = { ...updated, hero: { ...updated.hero, ctaHref: issue.autoFixValue } };
    } else if (issue.path === "hero.imageAlt") {
      updated = { ...updated, hero: { ...updated.hero, imageAlt: issue.autoFixValue } };
    }
    setConfig(updated);
    await saveDraftRevision(updated, `Restored verified intake value for ${issue.path}.`);
  }

  async function handleImageUpload(file: File | null) {
    if (!file || !config) return;
    setUploading(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("altText", uploadAlt.trim() || `${config.hero.headline} photo`);
      form.append("rightsConfirmed", String(uploadRights));

      const res = await fetch("/api/v1/media", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Image upload rejected.");
        return;
      }

      let updated: SiteConfig;
      if (uploadTarget === "hero") {
        updated = {
          ...config,
          hero: {
            ...config.hero,
            imageUrl: data.asset.previewUrl,
            imageAlt: data.asset.altText,
          },
        };
      } else {
        updated = {
          ...config,
          gallery: [
            ...config.gallery,
            {
              id: data.asset.id,
              url: data.asset.previewUrl,
              alt: data.asset.altText,
              rightsConfirmed: true,
            },
          ],
        };
      }
      setConfig(updated);
      setUploadAlt("");
      await saveDraftRevision(updated, `Uploaded verified ${data.asset.mimeType} image to ${uploadTarget}.`);
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRollback(versionId: string) {
    setRollingBackId(versionId);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/v1/websites/${siteId}/rollback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Rollback failed.");
        return;
      }
      await loadSite();
      setMessage(`Rolled back live site to approved revision ${data.rolledBackToRevision}.`);
    } catch {
      setError("Network error while rolling back.");
    } finally {
      setRollingBackId(null);
    }
  }

  async function handleApprove() {
    if (!payload?.latestVersion) return;
    setApproving(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/websites/${siteId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId: payload.latestVersion.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Cannot approve this revision.");
        return;
      }
      router.push(`/publish/${siteId}`);
    } catch {
      setError("Network error while approving revision.");
    } finally {
      setApproving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Loading studio editor...
        </p>
      </div>
    );
  }

  if (error && !payload) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-gutter-md bg-light-surface p-gutter-xl">
        <p className="font-body text-body-lg text-light-error">{error}</p>
        <Link
          href="/dashboard"
          className="px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (!payload || !config || !validation) return null;

  const blockingIssues = validation.issues.filter((i) => i.severity === "blocking");
  const advisoryIssues = validation.issues.filter((i) => i.severity === "advisory");
  const canApprove = blockingIssues.length === 0;
  const latestRev = payload.latestVersion?.revision ?? 1;
  const hasContactBlocking = blockingIssues.some((i) => i.section === "contact");

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      {/* Editor Top Bar */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <Link
            href="/dashboard"
            aria-label="Back to dashboard"
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
          </Link>
          <div className="flex flex-col">
            <div className="flex items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-sm text-light-on-surface">
                {payload.business.name}
              </h1>
              <span
                className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                  payload.latestVersion?.status === "approved"
                    ? "bg-success-container text-on-success-container"
                    : "bg-warning-container text-on-warning-container"
                }`}
              >
                {payload.latestVersion?.status === "approved"
                  ? `Approved rev ${latestRev}`
                  : `Draft rev ${latestRev}`}
              </span>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              {payload.template.name} · {payload.versions.length} revision(s) saved
            </span>
          </div>
        </div>

        {/* Viewport Switcher */}
        <div
          className="inline-flex items-center gap-gutter-xs bg-light-surface-container-low p-gutter-xs rounded border border-light-outline-variant"
          role="group"
          aria-label="Preview viewport"
        >
          <button
            type="button"
            onClick={() => setViewport("desktop")}
            className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded font-label text-label-md ${
              viewport === "desktop"
                ? "bg-light-surface-container-lowest text-light-on-surface shadow-sm"
                : "text-light-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              desktop_windows
            </span>
            <span>Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded font-label text-label-md ${
              viewport === "mobile"
                ? "bg-light-surface-container-lowest text-light-on-surface shadow-sm"
                : "text-light-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              smartphone
            </span>
            <span>Mobile (375px)</span>
          </button>
        </div>

        {/* Editor Actions */}
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveDraftRevision(config)}
            className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-label-lg hover:bg-light-surface-container-low disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save draft"}
          </button>
          <button
            type="button"
            disabled={!canApprove || approving}
            onClick={handleApprove}
            title={canApprove ? "Approve and continue to publish" : "Fix blocking issues first"}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded font-label text-label-lg ${
              canApprove
                ? "bg-light-primary text-light-on-primary hover:bg-light-primary-container"
                : "bg-light-surface-container-high text-light-on-surface-variant cursor-not-allowed"
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {canApprove ? "verified" : "lock"}
            </span>
            <span>{approving ? "Approving..." : "Approve & Publish"}</span>
          </button>
        </div>
      </header>

      {(message || error) && (
        <div
          role={error ? "alert" : "status"}
          className={`px-gutter-xl py-gutter-sm font-label text-label-md ${
            error
              ? "bg-light-error-container text-light-on-error-container"
              : "bg-success-container text-on-success-container"
          }`}
        >
          {error || message}
        </div>
      )}

      {/* 3-Pane Studio Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Rail: Sections & Quick Edit Controls */}
        <aside className="lg:col-span-3 bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant p-gutter-md flex flex-col gap-gutter-md overflow-y-auto">
          <span className="font-label text-label-md text-light-on-surface-variant px-gutter-xs">
            Sections &amp; Editor
          </span>

          <nav aria-label="Page sections" className="flex flex-col gap-gutter-xs">
            {(
              [
                ["hero", "Hero", "check_circle", "text-success"],
                ["about", "About", "check_circle", "text-success"],
                ["items", `Items (${config.itemsSection.items.length})`, "check_circle", "text-success"],
                [
                  "contact",
                  "Contact & Hours",
                  hasContactBlocking ? "error" : "check_circle",
                  hasContactBlocking ? "text-light-error" : "text-success",
                ],
                ["media", "Upload Media", "add_photo_alternate", "text-light-primary"],
                ["palette", "Theme Colors", "palette", "text-light-primary"],
                ["history", `History (${payload.versions.length})`, "history", "text-light-primary"],
              ] as const
            ).map(([key, label, icon, color]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveSection(key)}
                className={`flex items-center justify-between px-gutter-sm py-gutter-sm rounded font-label text-label-md ${
                  activeSection === key
                    ? "bg-light-secondary-container text-light-on-secondary-container"
                    : "text-light-on-surface-variant hover:bg-light-surface-container-low"
                }`}
              >
                <span>{label}</span>
                <span className={`material-symbols-outlined text-body-md ${color}`} aria-hidden="true">
                  {icon}
                </span>
              </button>
            ))}
          </nav>

          {/* Active Section Form Fields */}
          <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-md">
            {activeSection === "hero" && (
              <>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Headline</label>
                  <input
                    type="text"
                    value={config.hero.headline}
                    onChange={(e) =>
                      setConfig({ ...config, hero: { ...config.hero, headline: e.target.value } })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Subheadline</label>
                  <textarea
                    rows={3}
                    value={config.hero.subheadline}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        hero: { ...config.hero, subheadline: e.target.value },
                      })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">CTA Button Label</label>
                  <input
                    type="text"
                    value={config.hero.ctaLabel}
                    onChange={(e) =>
                      setConfig({ ...config, hero: { ...config.hero, ctaLabel: e.target.value } })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
              </>
            )}

            {activeSection === "about" && (
              <>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">About Heading</label>
                  <input
                    type="text"
                    value={config.about.heading}
                    onChange={(e) =>
                      setConfig({ ...config, about: { ...config.about, heading: e.target.value } })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">About Copy</label>
                  <textarea
                    rows={4}
                    value={config.about.body}
                    onChange={(e) =>
                      setConfig({ ...config, about: { ...config.about, body: e.target.value } })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
              </>
            )}

            {activeSection === "items" && (
              <div className="flex flex-col gap-gutter-sm">
                <label className="font-label text-label-md">Section Heading</label>
                <input
                  type="text"
                  value={config.itemsSection.heading}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      itemsSection: { ...config.itemsSection, heading: e.target.value },
                    })
                  }
                  className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                />
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Note: Changing prices away from intake facts triggers a Quality Inspector blocking
                  alert.
                </p>
              </div>
            )}

            {activeSection === "contact" && (
              <>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Phone</label>
                  <input
                    type="text"
                    value={config.contact.phone}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact: { ...config.contact, phone: e.target.value },
                      })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md tabular-nums"
                  />
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Verified intake: {payload.business.intake.phone}
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Address</label>
                  <input
                    type="text"
                    value={config.contact.address}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact: { ...config.contact, address: e.target.value },
                      })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Hours</label>
                  <input
                    type="text"
                    value={config.contact.hours}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact: { ...config.contact, hours: e.target.value },
                      })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
              </>
            )}

            {activeSection === "media" && (
              <div className="flex flex-col gap-gutter-sm">
                <label className="font-label text-label-md">Upload target</label>
                <select
                  value={uploadTarget}
                  onChange={(e) => setUploadTarget(e.target.value as "hero" | "gallery")}
                  className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                >
                  <option value="hero">Hero banner image</option>
                  <option value="gallery">Add to photo gallery</option>
                </select>

                <label className="font-label text-label-md">Image alt text *</label>
                <input
                  type="text"
                  value={uploadAlt}
                  onChange={(e) => setUploadAlt(e.target.value)}
                  placeholder="Describe the photo for accessibility"
                  className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                />

                <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={uploadRights}
                    onChange={(e) => setUploadRights(e.target.checked)}
                    className="rounded border-light-outline text-light-primary"
                  />
                  <span className="font-body text-body-sm">I own rights to this image</span>
                </label>

                <label className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-md cursor-pointer hover:bg-light-primary-container">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    upload_file
                  </span>
                  <span>{uploading ? "Validating..." : "Choose JPG/PNG/WebP"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={(e) => handleImageUpload(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Max 5 MB. Magic-byte verified; SVG and executables are rejected server-side.
                </p>
              </div>
            )}

            {activeSection === "history" && (
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md">Immutable revisions</span>
                {payload.versions.map((ver) => {
                  const isLive =
                    payload.website.isPublished &&
                    payload.website.publishedVersionId === ver.id;
                  return (
                    <div
                      key={ver.id}
                      className="p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-xs"
                    >
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <span className="font-mono text-mono-sm text-light-on-surface">
                          Rev {ver.revision}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                            isLive
                              ? "bg-success-container text-on-success-container"
                              : ver.status === "approved"
                                ? "bg-light-secondary-container text-light-on-secondary-container"
                                : "bg-warning-container text-on-warning-container"
                          }`}
                        >
                          {isLive ? "Live" : ver.status}
                        </span>
                      </div>
                      {ver.status === "approved" && !isLive && (
                        <button
                          type="button"
                          disabled={rollingBackId === ver.id}
                          onClick={() => handleRollback(ver.id)}
                          className="self-start px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-primary hover:border-light-primary"
                        >
                          {rollingBackId === ver.id ? "Rolling back..." : "Rollback to rev " + ver.revision}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {activeSection === "palette" && (
              <div className="flex flex-col gap-gutter-sm">
                <label className="font-label text-label-md">Primary Brand Color</label>
                <div className="flex items-center gap-gutter-sm">
                  {["#005C55", "#0F766E", "#7F4025", "#181C1C", "#15803D"].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Select color ${hex}`}
                      onClick={() =>
                        setConfig({ ...config, palette: { ...config.palette, primary: hex } })
                      }
                      className={`w-8 h-8 rounded-full border-2 ${
                        config.palette.primary === hex
                          ? "border-light-on-surface scale-110"
                          : "border-transparent"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Center Pane: Live Preview Canvas */}
        <main className="lg:col-span-6 p-gutter-md sm:p-gutter-xl overflow-y-auto flex flex-col items-center bg-light-surface-container-low">
          <div
            className={`w-full transition-all duration-state-change bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden ${
              viewport === "mobile" ? "max-w-[375px]" : "max-w-3xl"
            }`}
          >
            <PublicSiteRenderer
              slug={payload.website.slug}
              config={config}
              layoutStyle={payload.template.layoutStyle}
              isPreview
              flaggedSection={hasContactBlocking ? "contact" : null}
            />
          </div>
        </main>

        {/* Right Rail: Quality Inspector */}
        <aside className="lg:col-span-3 bg-light-surface-container-lowest border-t lg:border-t-0 lg:border-l border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Quality inspector
              </h2>
              <span
                className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                  blockingIssues.length > 0
                    ? "bg-light-error-container text-light-on-error-container"
                    : "bg-success-container text-on-success-container"
                }`}
              >
                {blockingIssues.length} blocking
              </span>
            </div>

            {blockingIssues.length === 0 && (
              <div className="bg-success-container/60 border border-success rounded-md p-gutter-md flex items-center gap-gutter-sm text-on-success-container">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  verified
                </span>
                <span className="font-label text-label-md">
                  All deterministic fact &amp; safety checks passed.
                </span>
              </div>
            )}

            {/* Blocking Issues */}
            {blockingIssues.map((issue) => (
              <article
                key={issue.id}
                className="bg-light-error-container/40 border border-light-error rounded-md p-gutter-md flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center gap-gutter-xs text-light-error">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    error
                  </span>
                  <span className="font-label text-label-md capitalize">
                    Blocking · {issue.section}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface">{issue.message}</p>
                <div className="flex flex-wrap gap-gutter-xs">
                  {issue.autoFixValue && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleAutoFix(issue)}
                      className="px-gutter-md py-gutter-xs bg-light-primary text-light-on-primary rounded font-label text-label-md hover:bg-light-primary-container"
                    >
                      Restore intake value
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSection(
                        issue.section === "contact"
                          ? "contact"
                          : issue.section === "hero"
                            ? "hero"
                            : "items"
                      )
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant bg-light-surface-container-lowest rounded font-label text-label-md"
                  >
                    Jump to section
                  </button>
                </div>
              </article>
            ))}

            {/* Advisory Issues */}
            {advisoryIssues.map((issue) => (
              <article
                key={issue.id}
                className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center gap-gutter-xs text-warning">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    info
                  </span>
                  <span className="font-label text-label-md capitalize">
                    Advisory · {issue.section}
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {issue.message}
                </p>
              </article>
            ))}
          </div>

          <p className="font-body text-body-sm text-light-on-surface-variant pt-gutter-md border-t border-light-outline-variant">
            Approval unlocks once all blocking issues are resolved and saved.
          </p>
        </aside>
      </div>
    </div>
  );
}
