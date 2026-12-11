"use client";

import { FormEvent, useState } from "react";
import { SiteConfig } from "@/lib/types";
import { isSafeHref } from "@/lib/ai/inspector";

interface PublicSiteRendererProps {
  slug: string;
  config: SiteConfig;
  layoutStyle?: "editorial" | "grid" | "cards";
  isPreview?: boolean;
  flaggedSection?: string | null;
}

export function PublicSiteRenderer({
  slug,
  config,
  layoutStyle = "editorial",
  isPreview = false,
  flaggedSection = null,
}: PublicSiteRendererProps) {
  const [visitorName, setVisitorName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const safeCtaHref = isSafeHref(config.hero.ctaHref) ? config.hero.ctaHref : "#enquiry";
  const isBn = config.locale === "bn";

  const activeLayout = config.designStyle?.layout ?? layoutStyle;
  const inferredFontPair: "modern" | "serif" | "bold" =
    config.designStyle?.fontPair ??
    (config.itemsSection.type === "packages" ||
    config.templateSlug.includes("salon") ||
    config.templateSlug.includes("atelier") ||
    config.templateSlug.includes("storyteller")
      ? "serif"
      : config.itemsSection.type === "menu" && activeLayout !== "grid"
        ? "bold"
        : "modern");

  const headingFontClass =
    inferredFontPair === "serif"
      ? "font-serif tracking-tight"
      : inferredFontPair === "bold"
        ? "font-display tracking-tighter font-extrabold"
        : "font-headline tracking-tight";

  const showTrustBar = config.designStyle?.showTrustBar !== false;
  const showGallery = config.designStyle?.showGallery !== false && config.gallery.length > 0;
  const isPortfolioFirst = config.itemsSection.type === "packages";

  const gallerySection = showGallery ? (
    <section
      id="sec-gallery"
      className="px-gutter-lg max-w-5xl w-full mx-auto flex flex-col gap-gutter-md"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
        <h2 className={`${headingFontClass} text-headline-md text-light-on-surface`}>
          {isPortfolioFirst
            ? isBn
              ? "নির্বাচিত পোর্টফোলিও"
              : "Selected Works"
            : isBn
              ? "গ্যালারি"
              : "Gallery"}
        </h2>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          {String(config.gallery.length).padStart(2, "0")} {isBn ? "টি ছবি" : "frames"}
        </span>
      </div>
      <div
        className={`grid gap-gutter-md ${
          isPortfolioFirst ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 sm:grid-cols-3"
        }`}
      >
        {config.gallery.map((img, idx) => (
          <figure
            key={img.id}
            className="group overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-sm"
          >
            <img
              src={img.url}
              alt={img.alt || config.hero.headline}
              className={`w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                isPortfolioFirst ? "h-56" : "h-40"
              }`}
            />
            {isPortfolioFirst && (
              <figcaption className="px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-xs border-t border-light-outline-variant">
                <span className="font-body text-body-sm text-light-on-surface truncate">
                  {img.alt || `${config.hero.headline} #${idx + 1}`}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  ) : null;

  async function handleEnquiry(e: FormEvent) {
    e.preventDefault();
    if (isPreview) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch(`/api/v1/public/sites/${encodeURIComponent(slug)}/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorName,
          contact,
          message,
          website_url: honeypot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || "Could not submit enquiry.");
        return;
      }
      setSubmitted(true);
      setVisitorName("");
      setContact("");
      setMessage("");
    } catch {
      setFormError("Network error submitting enquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-full flex flex-col text-light-on-surface"
      style={{
        backgroundColor: config.palette.surface,
        fontFamily: isBn ? '"Noto Sans Bengali", "Geist", sans-serif' : undefined,
      }}
    >
      {/* Site Header */}
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest/95 backdrop-blur border-b border-light-outline-variant px-gutter-md sm:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: config.palette.primary }}
            aria-hidden="true"
          />
          <span className="font-headline text-headline-sm text-light-on-surface truncate">
            {config.hero.headline}
          </span>
        </div>
        <nav aria-label="Site navigation" className="hidden md:flex items-center gap-gutter-md">
          {config.about.body && (
            <a
              href="#sec-about"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              {isBn ? "আমাদের সম্পর্কে" : "About"}
            </a>
          )}
          <a
            href="#items"
            className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            {config.itemsSection.heading}
          </a>
          <a
            href="#sec-contact"
            className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            {isBn ? "যোগাযোগ" : "Contact"}
          </a>
        </nav>
        <a
          href="#enquiry"
          className="px-gutter-md py-gutter-xs rounded-full font-label text-label-md text-white shrink-0 shadow-sm hover:opacity-95 transition-opacity"
          style={{ backgroundColor: config.palette.primary }}
        >
          {isBn ? "যোগাযোগ" : "Enquire"}
        </a>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-xl">
        {/* Hero Section — Distinct visual layout per template layoutStyle */}
        {activeLayout === "editorial" ? (
          <section
            id="sec-hero"
            style={{
              backgroundColor: config.palette.heroBg,
              color: config.palette.heroText,
            }}
          >
            <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-gutter-xl items-center">
              <div className="md:col-span-7 flex flex-col gap-gutter-md">
                <span
                  className="self-start px-gutter-sm py-1 rounded-full font-label text-label-sm uppercase tracking-wider text-white"
                  style={{ backgroundColor: config.palette.accent }}
                >
                  {isBn ? "যাচাইকৃত স্থানীয় ব্যবসা" : "Verified Local Business"}
                </span>
                <h1 className={`${headingFontClass} text-display-lg-mobile sm:text-headline-lg text-balance`}>
                  {config.hero.headline}
                </h1>
                <p className="font-body text-body-md opacity-95 max-w-xl leading-relaxed">
                  {config.hero.subheadline}
                </p>
                <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
                  <a
                    href={safeCtaHref}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg text-white shadow-sm hover:opacity-95 transition-opacity"
                    style={{ backgroundColor: config.palette.primary }}
                  >
                    <span>{config.hero.ctaLabel}</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </a>
                  {config.contact.phone && (
                    <a
                      href={`tel:${config.contact.phone.replace(/[^0-9+]/g, "")}`}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full border border-current/30 font-label text-label-md hover:opacity-90"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        call
                      </span>
                      <span className="tabular-nums">{config.contact.phone}</span>
                    </a>
                  )}
                </div>
              </div>
              {config.hero.imageUrl && (
                <div className="md:col-span-5">
                  <img
                    src={config.hero.imageUrl}
                    alt={config.hero.imageAlt || config.hero.headline}
                    className="w-full h-56 sm:h-72 object-cover rounded-2xl shadow-xl border border-white/15"
                  />
                </div>
              )}
            </div>
          </section>
        ) : activeLayout === "cards" ? (
          <section id="sec-hero" className="px-gutter-lg pt-gutter-lg max-w-5xl w-full mx-auto">
            <div
              className="rounded-2xl overflow-hidden shadow-lg border border-light-outline-variant"
              style={{
                backgroundColor: config.palette.heroBg,
                color: config.palette.heroText,
              }}
            >
              {config.hero.imageUrl && (
                <img
                  src={config.hero.imageUrl}
                  alt={config.hero.imageAlt || config.hero.headline}
                  className="w-full h-56 sm:h-72 object-cover"
                />
              )}
              <div className="p-gutter-lg sm:p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
                <span
                  className="px-gutter-sm py-1 rounded-full font-label text-label-sm uppercase tracking-wider text-white"
                  style={{ backgroundColor: config.palette.accent }}
                >
                  {config.itemsSection.heading}
                </span>
                <h1 className={`${headingFontClass} text-display-lg-mobile sm:text-headline-lg text-balance max-w-2xl`}>
                  {config.hero.headline}
                </h1>
                <p className="font-body text-body-md opacity-95 max-w-xl leading-relaxed">
                  {config.hero.subheadline}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
                  <a
                    href={safeCtaHref}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg text-white shadow-sm hover:opacity-95"
                    style={{ backgroundColor: config.palette.primary }}
                  >
                    <span>{config.hero.ctaLabel}</span>
                  </a>
                  <a
                    href="#items"
                    className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded-full border border-current/30 font-label text-label-md hover:opacity-90"
                  >
                    {isBn ? "তালিকা দেখুন" : "View offerings"}
                  </a>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section id="sec-hero" className="relative">
            {config.hero.imageUrl && (
              <img
                src={config.hero.imageUrl}
                alt={config.hero.imageAlt || config.hero.headline}
                className="w-full h-56 sm:h-72 object-cover"
              />
            )}
            <div
              className="px-gutter-lg py-gutter-xl"
              style={{
                backgroundColor: config.palette.heroBg,
                color: config.palette.heroText,
              }}
            >
              <div className="max-w-5xl mx-auto flex flex-col gap-gutter-sm">
                <h1 className={`${headingFontClass} text-display-lg-mobile sm:text-headline-lg text-balance`}>
                  {config.hero.headline}
                </h1>
                <p className="font-body text-body-md opacity-95 max-w-2xl leading-relaxed">
                  {config.hero.subheadline}
                </p>
                <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
                  <a
                    href={safeCtaHref}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg text-white shadow-sm hover:opacity-95"
                    style={{ backgroundColor: config.palette.primary }}
                  >
                    <span>{config.hero.ctaLabel}</span>
                  </a>
                  <a
                    href="#sec-contact"
                    className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded-full border border-current/30 font-label text-label-md hover:opacity-90"
                  >
                    {isBn ? "ঠিকানা ও সময়" : "Hours & location"}
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Quick Info Trust Bar */}
        {showTrustBar && (
        <section className="px-gutter-lg max-w-5xl w-full mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md shrink-0"
                style={{ color: config.palette.primary }}
                aria-hidden="true"
              >
                call
              </span>
              <div className="min-w-0">
                <span className="block font-label text-label-sm text-light-on-surface-variant">
                  {isBn ? "ফোন" : "Phone"}
                </span>
                <span className="block font-label text-label-md text-light-on-surface tabular-nums truncate">
                  {config.contact.phone || "—"}
                </span>
              </div>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md shrink-0"
                style={{ color: config.palette.primary }}
                aria-hidden="true"
              >
                schedule
              </span>
              <div className="min-w-0">
                <span className="block font-label text-label-sm text-light-on-surface-variant">
                  {isBn ? "খোলার সময়" : "Hours"}
                </span>
                <span className="block font-label text-label-md text-light-on-surface truncate">
                  {config.contact.hours || "By appointment"}
                </span>
              </div>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md shrink-0"
                style={{ color: config.palette.primary }}
                aria-hidden="true"
              >
                location_on
              </span>
              <div className="min-w-0">
                <span className="block font-label text-label-sm text-light-on-surface-variant">
                  {isBn ? "অবস্থান" : "Location"}
                </span>
                <span className="block font-label text-label-md text-light-on-surface truncate">
                  {config.contact.address || "—"}
                </span>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Portfolio-First Gallery (Rowan Monroe style for Photography) */}
        {isPortfolioFirst && gallerySection}

        {/* About Section */}
        {config.about.body && (
          <section id="sec-about" className="px-gutter-lg max-w-5xl w-full mx-auto">
            <div
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-xs shadow-sm"
              style={{ borderLeftWidth: "4px", borderLeftColor: config.palette.accent }}
            >
              <h2 className={`${headingFontClass} text-headline-sm text-light-on-surface`}>
                {config.about.heading}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed">
                {config.about.body}
              </p>
            </div>
          </section>
        )}

        {/* Items Section (Menu / Services / Courses / Packages) */}
        <section
          id="items"
          className="px-gutter-lg max-w-5xl w-full mx-auto flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
            <h2 className={`${headingFontClass} text-headline-md text-light-on-surface`}>
              {config.itemsSection.heading}
            </h2>
            {config.itemsSection.subtitle && (
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {config.itemsSection.subtitle}
              </span>
            )}
          </div>

          {config.itemsSection.extraMeta && (
            <div className="flex flex-wrap gap-gutter-sm">
              {Object.entries(config.itemsSection.extraMeta).map(([k, v]) => (
                <span
                  key={k}
                  className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-md text-light-on-surface"
                >
                  {k}: {v}
                </span>
              ))}
            </div>
          )}

          {activeLayout === "cards" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {config.itemsSection.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-md shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-gutter-sm"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-0.5">
                      {config.itemsSection.type === "courses" && (
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          Track {String(idx + 1).padStart(2, "0")}
                        </span>
                      )}
                      <h3 className={`${headingFontClass} text-title-md text-light-on-surface`}>
                        {item.name}
                      </h3>
                    </div>
                    <span
                      className="px-gutter-sm py-0.5 rounded-full font-mono text-mono-sm text-white tabular-nums shrink-0"
                      style={{ backgroundColor: config.palette.primary }}
                    >
                      {item.price}
                    </span>
                  </div>
                  {item.description && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {item.description}
                    </p>
                  )}
                  {item.duration && (
                    <span className="inline-flex items-center gap-1 font-body text-body-sm text-light-on-surface-variant">
                      <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                        schedule
                      </span>
                      <span>{item.duration}</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : activeLayout === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {config.itemsSection.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-md shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-gutter-sm"
                  style={{ borderTopWidth: "3px", borderTopColor: config.palette.accent }}
                >
                  <div className="flex flex-col gap-gutter-xs">
                    {config.itemsSection.type === "courses" && (
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        Track {String(idx + 1).padStart(2, "0")}
                      </span>
                    )}
                    <h3 className={`${headingFontClass} text-title-md text-light-on-surface`}>
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <div className="pt-gutter-xs border-t border-light-outline-variant flex items-center justify-between gap-gutter-xs">
                    <span className="font-mono text-mono-sm font-semibold text-light-on-surface tabular-nums">
                      {item.price}
                    </span>
                    {item.duration && (
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {item.duration}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl divide-y divide-light-outline-variant shadow-sm">
              {config.itemsSection.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-gutter-md flex items-start justify-between gap-gutter-md hover:bg-light-surface-container-low/50 transition-colors"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    {config.itemsSection.type === "courses" && (
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        Track {String(idx + 1).padStart(2, "0")}
                      </span>
                    )}
                    <h3 className={`${headingFontClass} text-title-md text-light-on-surface`}>
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {item.description}
                      </p>
                    )}
                    {item.duration && (
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Duration: {item.duration}
                      </span>
                    )}
                  </div>
                  <span
                    className="px-gutter-sm py-0.5 rounded font-mono text-mono-sm font-semibold tabular-nums shrink-0"
                    style={{
                      backgroundColor: config.palette.surface,
                      color: config.palette.primary,
                    }}
                  >
                    {item.price}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Gallery Section (for non-portfolio-first categories) */}
        {!isPortfolioFirst && gallerySection}

        {/* Contact Info Section */}
        <section
          id="sec-contact"
          className={`px-gutter-lg max-w-4xl w-full mx-auto flex flex-col gap-gutter-sm ${
            flaggedSection === "contact" ? "py-gutter-md bg-light-error-container/30 rounded-md" : ""
          }`}
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              {config.contact.heading}
            </h2>
            {flaggedSection === "contact" && (
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md">
                Mismatch detected
              </span>
            )}
          </div>
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs font-body text-body-md text-light-on-surface">
            <p className="tabular-nums font-label text-label-lg">
              {config.contact.phone || "(No phone number set)"}
            </p>
            <p>{config.contact.address}</p>
            {config.contact.hours && (
              <p className="text-light-on-surface-variant">{config.contact.hours}</p>
            )}
            {config.contact.serviceAreas && (
              <p className="text-light-on-surface-variant">
                Areas: {config.contact.serviceAreas}
              </p>
            )}
          </div>
        </section>

        {/* Visitor Enquiry Form (FR-14) */}
        <section id="enquiry" className="px-gutter-lg pb-gutter-xl max-w-4xl w-full mx-auto">
          <form
            onSubmit={handleEnquiry}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              {isBn ? "বার্তা পাঠান" : "Send an enquiry"}
            </h2>

            {submitted && (
              <div
                role="status"
                className="p-gutter-md rounded bg-success-container text-on-success-container font-label text-label-md"
              >
                {isBn
                  ? "আপনার বার্তা সফলভাবে পাঠানো হয়েছে!"
                  : "Enquiry sent! The business owner will follow up with you."}
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="p-gutter-md rounded bg-light-error-container text-light-on-error-container font-label text-label-md"
              >
                {formError}
              </div>
            )}

            {/* Honeypot anti-spam field */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="website_url">Website</label>
              <input
                id="website_url"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="vis-name" className="font-label text-label-md text-light-on-surface">
                  {isBn ? "আপনার নাম" : "Your name"}
                </label>
                <input
                  id="vis-name"
                  type="text"
                  required
                  disabled={isPreview}
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="Maya Lin"
                  className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="vis-contact"
                  className="font-label text-label-md text-light-on-surface"
                >
                  {isBn ? "ফোন বা ইমেইল" : "Phone or email"}
                </label>
                <input
                  id="vis-contact"
                  type="text"
                  required
                  disabled={isPreview}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="you@example.com"
                  className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
                />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vis-msg" className="font-label text-label-md text-light-on-surface">
                {isBn ? "বার্তা" : "Message"}
              </label>
              <textarea
                id="vis-msg"
                rows={3}
                required
                disabled={isPreview}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask about availability, pricing, or booking..."
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
              />
            </div>

            <button
              type="submit"
              disabled={isPreview || submitting}
              className="w-full py-gutter-sm text-white rounded font-label text-label-lg disabled:opacity-60"
              style={{ backgroundColor: config.palette.primary }}
            >
              {isPreview
                ? "Enquiry form active on published site"
                : submitting
                  ? "Sending..."
                  : isBn
                    ? "বার্তা পাঠান"
                    : "Send enquiry"}
            </button>
          </form>
        </section>
      </main>

      <footer className="border-t border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-gutter-md text-center">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          © 2026 {config.hero.headline} · Fact-verified &amp; hosted on XenoSites AI
        </p>
      </footer>
    </div>
  );
}
