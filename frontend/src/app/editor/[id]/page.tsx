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
    "hero" | "about" | "items" | "contact" | "media" | "palette" | "seo" | "history"
  >("hero");
  const [uploadAlt, setUploadAlt] = useState("");
  const [uploadRights, setUploadRights] = useState(true);
  const [uploadTarget, setUploadTarget] = useState<"hero" | "gallery">("hero");
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [galleryAltInput, setGalleryAltInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [rollingBackId, setRollingBackId] = useState<string | null>(null);

  function buildSuggestedItems(
    sectionType: SiteConfig["itemsSection"]["type"],
    neededCount: number,
    existingCount: number
  ) {
    const pools: Record<
      SiteConfig["itemsSection"]["type"],
      { name: string; description: string; price: string }[]
    > = {
      menu: [
        { name: "Signature Kacchi Biryani", description: "Basmati rice, tender mutton, saffron", price: "BDT 420" },
        { name: "Beef Tehari", description: "Mustard oil spiced rice", price: "BDT 320" },
        { name: "Chicken Roast Platter", description: "Polao with shahi roast", price: "BDT 350" },
        { name: "Shahi Borhani", description: "Spiced yogurt drink", price: "BDT 90" },
        { name: "Firni Dessert Cup", description: "Slow-simmered saffron milk", price: "BDT 110" },
      ],
      services: [
        { name: "Signature Cut & Style", description: "Consultation, wash, trim & finish", price: "BDT 1,200" },
        { name: "Organic Facial & Glow Care", description: "Deep cleansing skincare treatment", price: "BDT 2,500" },
        { name: "Complete Deluxe Package", description: "Full pampering & care session", price: "BDT 4,200" },
      ],
      packages: [
        { name: "Single Event Coverage", description: "2 photographers, 5 hours, 250 edited photos", price: "BDT 25,000" },
        { name: "Full Wedding Story", description: "3 photographers, 2 events, printed album", price: "BDT 58,000" },
      ],
      courses: [
        { name: "Foundation Batch", description: "Weekly live classes & practice sheets", price: "BDT 3,500" },
        { name: "Exam Prep Intensive", description: "Mock tests & 1-on-1 doubt clearing", price: "BDT 4,500" },
        { name: "Full Semester Track", description: "Complete syllabus with recordings", price: "BDT 6,000" },
      ],
    };
    const pool = pools[sectionType] ?? pools.services;
    const missing = Math.max(1, neededCount - existingCount);
    return Array.from({ length: missing }, (_, i) => {
      const tpl = pool[(existingCount + i) % pool.length];
      return {
        id: `item-fix-${Date.now()}-${i}`,
        name: tpl.name,
        description: tpl.description,
        price: tpl.price,
      };
    });
  }

  function applyIssueFix(current: SiteConfig, issue: ValidationIssue): { updated: SiteConfig; note: string } {
    let updated: SiteConfig = { ...current };
    let note = `Fixed ${issue.code}.`;

    if (issue.path === "schemaVersion") {
      updated = { ...updated, schemaVersion: "1.1" };
      note = "Updated draft to schema version 1.1.";
    } else if (issue.path === "contact.phone" && issue.autoFixValue) {
      updated = { ...updated, contact: { ...updated.contact, phone: issue.autoFixValue } };
      note = `Restored verified intake phone (${issue.autoFixValue}).`;
    } else if (issue.path === "contact.address" && issue.autoFixValue) {
      updated = { ...updated, contact: { ...updated.contact, address: issue.autoFixValue } };
      note = "Restored verified intake address.";
    } else if (issue.path === "contact.hours" && issue.autoFixValue) {
      updated = { ...updated, contact: { ...updated.contact, hours: issue.autoFixValue } };
      note = "Restored verified opening hours.";
    } else if (issue.path === "hero.ctaHref") {
      updated = { ...updated, hero: { ...updated.hero, ctaHref: issue.autoFixValue || "#enquiry" } };
      note = "Replaced unsafe CTA link with #enquiry.";
    } else if (issue.path === "hero.imageAlt") {
      updated = {
        ...updated,
        hero: {
          ...updated.hero,
          imageAlt: issue.autoFixValue || `${payload?.business.name ?? "Business"} featured showcase`,
        },
      };
      note = "Added accessible alt text to hero image.";
    } else if (issue.code === "FACT_PRICE_MISMATCH" && issue.autoFixValue) {
      const parts = issue.path.split(".");
      const itemId = parts[2];
      updated = {
        ...updated,
        itemsSection: {
          ...updated.itemsSection,
          items: updated.itemsSection.items.map((it) =>
            it.id === itemId ? { ...it, price: issue.autoFixValue! } : it
          ),
        },
      };
      note = `Restored verified intake price (${issue.autoFixValue}).`;
    } else if (
      issue.code === "MIN_MENU_ITEMS" ||
      issue.code === "MIN_SERVICES_REQUIRED" ||
      issue.code === "MIN_PACKAGES_REQUIRED"
    ) {
      const requiredCount =
        issue.code === "MIN_MENU_ITEMS" ? 5 : issue.code === "MIN_SERVICES_REQUIRED" ? 3 : 2;
      const added = buildSuggestedItems(
        updated.itemsSection.type,
        requiredCount,
        updated.itemsSection.items.length
      );
      updated = {
        ...updated,
        itemsSection: {
          ...updated.itemsSection,
          items: [...updated.itemsSection.items, ...added],
        },
      };
      setActiveSection("items");
      note = `Added ${added.length} required ${updated.itemsSection.type} item(s). You can customize them in Items.`;
    } else if (issue.code === "TEMPLATE_SECTION_INCOMPATIBLE" && payload) {
      const allowedType = (["menu", "services", "courses", "packages"] as const).find((s) =>
        payload.template.supportedSections.includes(s)
      );
      if (allowedType) {
        updated = {
          ...updated,
          itemsSection: { ...updated.itemsSection, type: allowedType },
        };
        note = `Aligned section type to "${allowedType}" for ${payload.template.name}.`;
      }
    } else if (issue.code === "GALLERY_MISSING_ALT") {
      const idx = Number(issue.path.split(".")[1]);
      updated = {
        ...updated,
        gallery: updated.gallery.map((g, i) =>
          i === idx
            ? { ...g, alt: `${payload?.business.name ?? "Business"} gallery photo ${i + 1}` }
            : g
        ),
      };
      note = `Added alt text for gallery image ${idx + 1}.`;
    } else if (issue.code === "ADVISORY_HERO_LENGTH") {
      const raw = updated.hero.subheadline.trim();
      let shortened = raw.slice(0, 117);
      const lastSpace = shortened.lastIndexOf(" ");
      if (lastSpace > 70) shortened = shortened.slice(0, lastSpace);
      shortened = shortened.replace(/[,;:\s]+$/, "") + ".";
      updated = { ...updated, hero: { ...updated.hero, subheadline: shortened } };
      setActiveSection("hero");
      note = `Shortened hero description to ${shortened.length} characters for clean 375px mobile fit.`;
    }

    return { updated, note };
  }

  async function handleAutoFix(issue: ValidationIssue) {
    if (!config) return;
    const { updated, note } = applyIssueFix(config, issue);
    setConfig(updated);
    await saveDraftRevision(updated, note);
  }

  async function handleFixAllIssues() {
    if (!config || !validation || validation.issues.length === 0) return;
    let updated: SiteConfig = { ...config };
    for (const issue of validation.issues) {
      updated = applyIssueFix(updated, issue).updated;
    }
    setConfig(updated);
    await saveDraftRevision(
      updated,
      `Auto-fixed ${validation.issues.length} Quality Inspector issue(s).`
    );
  }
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
                ["media", `Media & Gallery (${config.gallery.length})`, "add_photo_alternate", "text-light-primary"],
                ["palette", "Theme & Style", "palette", "text-light-primary"],
                ["seo", "SEO & Meta", "search", "text-light-primary"],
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
                  <div className="flex items-center justify-between">
                    <label className="font-label text-label-md">Subheadline</label>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        config.hero.subheadline.length > 120
                          ? "text-warning"
                          : "text-light-on-surface-variant"
                      }`}
                    >
                      {config.hero.subheadline.length}/120
                    </span>
                  </div>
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
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">CTA Button Link</label>
                  <input
                    type="text"
                    value={config.hero.ctaHref}
                    placeholder="#items, #enquiry, https://..."
                    onChange={(e) =>
                      setConfig({ ...config, hero: { ...config.hero, ctaHref: e.target.value } })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-mono text-mono-sm"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Hero Image URL</label>
                  <input
                    type="url"
                    value={config.hero.imageUrl}
                    placeholder="https://..."
                    onChange={(e) =>
                      setConfig({ ...config, hero: { ...config.hero, imageUrl: e.target.value } })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-sm"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Hero Image Alt Text</label>
                  <input
                    type="text"
                    value={config.hero.imageAlt}
                    placeholder="Accessible description of hero photo"
                    onChange={(e) =>
                      setConfig({ ...config, hero: { ...config.hero, imageAlt: e.target.value } })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-sm"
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
                <label className="font-label text-label-md">Section Subtitle</label>
                <input
                  type="text"
                  value={config.itemsSection.subtitle}
                  placeholder="Short subtitle or hours note"
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      itemsSection: { ...config.itemsSection, subtitle: e.target.value },
                    })
                  }
                  className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-sm"
                />

                <div className="flex items-center justify-between pt-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    Items ({config.itemsSection.items.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        itemsSection: {
                          ...config.itemsSection,
                          items: [
                            ...config.itemsSection.items,
                            {
                              id: `item-${Date.now()}`,
                              name: "New service / item",
                              description: "Short description",
                              price: "BDT 500",
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm text-light-primary"
                  >
                    + Add item
                  </button>
                </div>

                {config.itemsSection.items.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant p-gutter-sm rounded bg-light-surface-container-low">
                    No items yet. Click &ldquo;+ Add item&rdquo; above or use Auto-fix in the
                    Quality Inspector.
                  </p>
                ) : (
                  <div className="flex flex-col gap-gutter-sm max-h-72 overflow-y-auto pr-1">
                    {config.itemsSection.items.map((it, idx) => (
                      <div
                        key={it.id}
                        className="p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-xs"
                      >
                        <div className="flex items-center justify-between gap-gutter-xs">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Item {idx + 1}
                          </span>
                          <div className="flex items-center gap-gutter-xs">
                            {idx > 0 && (
                              <button
                                type="button"
                                aria-label={`Move item ${idx + 1} up`}
                                onClick={() => {
                                  const next = [...config.itemsSection.items];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  setConfig({
                                    ...config,
                                    itemsSection: { ...config.itemsSection, items: next },
                                  });
                                }}
                                className="px-1 text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm"
                              >
                                ↑
                              </button>
                            )}
                            {idx < config.itemsSection.items.length - 1 && (
                              <button
                                type="button"
                                aria-label={`Move item ${idx + 1} down`}
                                onClick={() => {
                                  const next = [...config.itemsSection.items];
                                  [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                  setConfig({
                                    ...config,
                                    itemsSection: { ...config.itemsSection, items: next },
                                  });
                                }}
                                className="px-1 text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm"
                              >
                                ↓
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label={`Remove item ${idx + 1}`}
                              onClick={() =>
                                setConfig({
                                  ...config,
                                  itemsSection: {
                                    ...config.itemsSection,
                                    items: config.itemsSection.items.filter((_, i) => i !== idx),
                                  },
                                })
                              }
                              className="text-light-error hover:underline font-label text-label-sm"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={it.name}
                          placeholder="Item name"
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              itemsSection: {
                                ...config.itemsSection,
                                items: config.itemsSection.items.map((row, i) =>
                                  i === idx ? { ...row, name: e.target.value } : row
                                ),
                              },
                            })
                          }
                          className="px-gutter-sm py-1 border border-light-outline-variant rounded bg-light-surface-container-lowest font-body text-body-sm"
                        />
                        <input
                          type="text"
                          value={it.description || ""}
                          placeholder="Short description"
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              itemsSection: {
                                ...config.itemsSection,
                                items: config.itemsSection.items.map((row, i) =>
                                  i === idx ? { ...row, description: e.target.value } : row
                                ),
                              },
                            })
                          }
                          className="px-gutter-sm py-1 border border-light-outline-variant rounded bg-light-surface-container-lowest font-body text-body-sm"
                        />
                        <div className="grid grid-cols-2 gap-gutter-xs">
                          <input
                            type="text"
                            value={it.price}
                            placeholder="Price (e.g. BDT 1,200)"
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                itemsSection: {
                                  ...config.itemsSection,
                                  items: config.itemsSection.items.map((row, i) =>
                                    i === idx ? { ...row, price: e.target.value } : row
                                  ),
                                },
                              })
                            }
                            className="px-gutter-sm py-1 border border-light-outline-variant rounded bg-light-surface-container-lowest font-body text-body-sm tabular-nums"
                          />
                          <input
                            type="text"
                            value={it.duration || ""}
                            placeholder="Duration (optional)"
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                itemsSection: {
                                  ...config.itemsSection,
                                  items: config.itemsSection.items.map((row, i) =>
                                    i === idx ? { ...row, duration: e.target.value } : row
                                  ),
                                },
                              })
                            }
                            className="px-gutter-sm py-1 border border-light-outline-variant rounded bg-light-surface-container-lowest font-body text-body-sm"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Note: Changing prices away from intake facts triggers a Quality Inspector blocking
                  alert.
                </p>
              </div>
            )}

            {activeSection === "contact" && (
              <>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Section Heading</label>
                  <input
                    type="text"
                    value={config.contact.heading}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact: { ...config.contact, heading: e.target.value },
                      })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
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
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Email (optional)</label>
                  <input
                    type="email"
                    value={config.contact.email || ""}
                    placeholder="hello@yourbusiness.com"
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact: { ...config.contact, email: e.target.value },
                      })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Service Areas (optional)</label>
                  <input
                    type="text"
                    value={config.contact.serviceAreas || ""}
                    placeholder="Gulshan, Banani, Dhanmondi"
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact: { ...config.contact, serviceAreas: e.target.value },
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

                {/* Add Gallery Photo by URL */}
                <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Add gallery photo by URL</span>
                  <input
                    type="url"
                    value={galleryUrlInput}
                    onChange={(e) => setGalleryUrlInput(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="px-gutter-sm py-1 border border-light-outline-variant rounded font-body text-body-sm"
                  />
                  <input
                    type="text"
                    value={galleryAltInput}
                    onChange={(e) => setGalleryAltInput(e.target.value)}
                    placeholder="Alt text description"
                    className="px-gutter-sm py-1 border border-light-outline-variant rounded font-body text-body-sm"
                  />
                  <button
                    type="button"
                    disabled={!galleryUrlInput.trim()}
                    onClick={() => {
                      const url = galleryUrlInput.trim();
                      if (!url) return;
                      setConfig({
                        ...config,
                        gallery: [
                          ...config.gallery,
                          {
                            id: `gal-${Date.now()}`,
                            url,
                            alt: galleryAltInput.trim() || `${config.hero.headline} gallery photo`,
                            rightsConfirmed: true,
                          },
                        ],
                      });
                      setGalleryUrlInput("");
                      setGalleryAltInput("");
                    }}
                    className="self-start px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm text-light-primary disabled:opacity-50"
                  >
                    + Add to gallery
                  </button>
                </div>

                {/* Existing Gallery Manager */}
                {config.gallery.length > 0 && (
                  <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md">
                      Gallery photos ({config.gallery.length})
                    </span>
                    <div className="flex flex-col gap-gutter-xs max-h-56 overflow-y-auto pr-1">
                      {config.gallery.map((img, idx) => (
                        <div
                          key={img.id}
                          className="p-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low flex items-center gap-gutter-xs"
                        >
                          <img
                            src={img.url}
                            alt={img.alt || `Gallery ${idx + 1}`}
                            className="w-10 h-10 object-cover rounded shrink-0"
                          />
                          <input
                            type="text"
                            value={img.alt}
                            placeholder="Alt text"
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                gallery: config.gallery.map((g, i) =>
                                  i === idx ? { ...g, alt: e.target.value } : g
                                ),
                              })
                            }
                            className="flex-1 min-w-0 px-2 py-1 border border-light-outline-variant rounded bg-light-surface-container-lowest font-body text-body-sm"
                          />
                          <button
                            type="button"
                            aria-label={`Delete gallery photo ${idx + 1}`}
                            onClick={() =>
                              setConfig({
                                ...config,
                                gallery: config.gallery.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-light-error font-label text-label-sm px-1 hover:underline shrink-0"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
              <div className="flex flex-col gap-gutter-md">
                {/* Layout & Typography Controls */}
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Layout Archetype</span>
                  <div className="grid grid-cols-3 gap-gutter-xs">
                    {(
                      [
                        ["editorial", "Editorial"],
                        ["cards", "Boutique"],
                        ["grid", "Grid"],
                      ] as const
                    ).map(([lay, label]) => {
                      const active = (config.designStyle?.layout ?? payload.template.layoutStyle) === lay;
                      return (
                        <button
                          key={lay}
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              designStyle: { ...config.designStyle, layout: lay },
                            })
                          }
                          className={`px-gutter-xs py-gutter-xs rounded border font-label text-label-sm ${
                            active
                              ? "bg-light-primary text-light-on-primary border-light-primary"
                              : "bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-light-primary"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Typography Style</span>
                  <div className="grid grid-cols-3 gap-gutter-xs">
                    {(
                      [
                        ["modern", "Modern"],
                        ["serif", "Serif"],
                        ["bold", "Bold"],
                      ] as const
                    ).map(([font, label]) => {
                      const active = (config.designStyle?.fontPair ?? "modern") === font;
                      return (
                        <button
                          key={font}
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              designStyle: { ...config.designStyle, fontPair: font },
                            })
                          }
                          className={`px-gutter-xs py-gutter-xs rounded border font-label text-label-sm ${
                            active
                              ? "bg-light-primary text-light-on-primary border-light-primary"
                              : "bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-light-primary"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section Visibility Toggles */}
                <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant">
                  <span className="font-label text-label-md">Section Visibility</span>
                  <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.designStyle?.showTrustBar !== false}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          designStyle: { ...config.designStyle, showTrustBar: e.target.checked },
                        })
                      }
                      className="rounded border-light-outline text-light-primary"
                    />
                    <span className="font-body text-body-sm">Show Quick-Info Trust Bar</span>
                  </label>
                  <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.designStyle?.showGallery !== false}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          designStyle: { ...config.designStyle, showGallery: e.target.checked },
                        })
                      }
                      className="rounded border-light-outline text-light-primary"
                    />
                    <span className="font-body text-body-sm">Show Photo Gallery</span>
                  </label>
                </div>

                {/* One-Click Theme Presets */}
                <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant">
                  <span className="font-label text-label-md">Reference Theme Presets</span>
                  <div className="grid grid-cols-2 gap-gutter-xs">
                    {[
                      {
                        name: "Hotpress",
                        palette: {
                          primary: "#B91C1C",
                          accent: "#A16207",
                          surface: "#FAF7F2",
                          heroBg: "#181512",
                          heroText: "#FEF9EF",
                        },
                      },
                      {
                        name: "Velvique",
                        palette: {
                          primary: "#6B4423",
                          accent: "#831843",
                          surface: "#FBF8F5",
                          heroBg: "#231B18",
                          heroText: "#F9F4EF",
                        },
                      },
                      {
                        name: "Eduleb",
                        palette: {
                          primary: "#3730A3",
                          accent: "#0F766E",
                          surface: "#F8FAFC",
                          heroBg: "#1E1B4B",
                          heroText: "#EEF2FF",
                        },
                      },
                      {
                        name: "Rowan Studio",
                        palette: {
                          primary: "#18181B",
                          accent: "#52525B",
                          surface: "#FAFAFA",
                          heroBg: "#09090B",
                          heroText: "#FAFAFA",
                        },
                      },
                      {
                        name: "Nordic Clean",
                        palette: {
                          primary: "#0369A1",
                          accent: "#0F766E",
                          surface: "#F8FBFD",
                          heroBg: "#0C2433",
                          heroText: "#F0F9FF",
                        },
                      },
                      {
                        name: "Emerald",
                        palette: {
                          primary: "#005C55",
                          accent: "#7F4025",
                          surface: "#F7FAF8",
                          heroBg: "#1F2927",
                          heroText: "#F2F6F5",
                        },
                      },
                    ].map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => setConfig({ ...config, palette: preset.palette })}
                        className="flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm text-light-on-surface"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: preset.palette.primary }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: preset.palette.accent }}
                        />
                        <span className="truncate">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Color Pickers */}
                <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
                  <span className="font-label text-label-md">Custom Palette</span>
                  {(
                    [
                      ["primary", "Primary Button"],
                      ["accent", "Accent Badge"],
                      ["surface", "Page Background"],
                      ["heroBg", "Hero Background"],
                      ["heroText", "Hero Text"],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-gutter-sm py-0.5"
                    >
                      <span className="font-body text-body-sm text-light-on-surface">{label}</span>
                      <div className="flex items-center gap-gutter-xs">
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {config.palette[key]}
                        </span>
                        <input
                          type="color"
                          value={config.palette[key]}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              palette: { ...config.palette, [key]: e.target.value },
                            })
                          }
                          className="w-7 h-7 rounded cursor-pointer border border-light-outline-variant"
                        />
                      </div>
                    </label>
                  ))}
                </div>

                {/* Site Language Switcher */}
                <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
                  <label className="font-label text-label-md">Site Language</label>
                  <select
                    value={config.locale}
                    onChange={(e) =>
                      setConfig({ ...config, locale: e.target.value as "en" | "bn" })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  >
                    <option value="en">English (en)</option>
                    <option value="bn">বাংলা (bn)</option>
                  </select>
                </div>
              </div>
            )}

            {activeSection === "seo" && (
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">SEO Page Title</label>
                  <input
                    type="text"
                    value={config.seo.title}
                    onChange={(e) =>
                      setConfig({ ...config, seo: { ...config.seo, title: e.target.value } })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Meta Description</label>
                  <textarea
                    rows={3}
                    value={config.seo.description}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        seo: { ...config.seo, description: e.target.value },
                      })
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
                <div className="p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Search Preview
                  </span>
                  <span className="font-label text-label-md text-light-primary truncate">
                    {config.seo.title || config.hero.headline}
                  </span>
                  <span className="font-mono text-mono-sm text-on-success-container truncate">
                    xenosites-ai.vercel.app/s/{payload.website.slug}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant line-clamp-2">
                    {config.seo.description || config.hero.subheadline}
                  </span>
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
              layoutStyle={config.designStyle?.layout ?? payload.template.layoutStyle}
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

            {validation.issues.length > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={handleFixAllIssues}
                className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-md hover:bg-light-primary-container disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  auto_fix_high
                </span>
                <span>
                  {saving
                    ? "Applying fixes..."
                    : `Auto-fix all (${validation.issues.length})`}
                </span>
              </button>
            )}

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
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleAutoFix(issue)}
                    className="px-gutter-md py-gutter-xs bg-light-primary text-light-on-primary rounded font-label text-label-md hover:bg-light-primary-container disabled:opacity-50"
                  >
                    {issue.autoFixValue ? "Restore intake value" : "Auto-fix issue"}
                  </button>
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
                <div className="flex flex-wrap gap-gutter-xs pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleAutoFix(issue)}
                    className="px-gutter-sm py-gutter-xs bg-light-primary text-light-on-primary rounded font-label text-label-sm hover:bg-light-primary-container disabled:opacity-50"
                  >
                    Auto-fix suggestion
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSection(
                        issue.section === "hero"
                          ? "hero"
                          : issue.section === "gallery"
                            ? "media"
                            : "items"
                      )
                    }
                    className="px-gutter-sm py-gutter-xs border border-light-outline-variant bg-light-surface-container-lowest rounded font-label text-label-sm"
                  >
                    Jump to section
                  </button>
                </div>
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
