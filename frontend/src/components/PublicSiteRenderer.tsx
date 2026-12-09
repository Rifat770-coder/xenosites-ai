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
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
        <span className="font-headline text-headline-sm text-light-on-surface truncate">
          {config.hero.headline}
        </span>
        <a
          href="#enquiry"
          className="px-gutter-sm py-gutter-xs rounded font-label text-label-md text-white shrink-0"
          style={{ backgroundColor: config.palette.primary }}
        >
          {isBn ? "যোগাযোগ" : "Enquire"}
        </a>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg">
        {/* Hero Section */}
        <section id="sec-hero" className="relative">
          {config.hero.imageUrl && (
            <img
              src={config.hero.imageUrl}
              alt={config.hero.imageAlt || config.hero.headline}
              className="w-full h-52 sm:h-64 object-cover"
            />
          )}
          <div
            className="p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-sm"
            style={{
              backgroundColor: config.palette.heroBg,
              color: config.palette.heroText,
            }}
          >
            <h1 className="font-display text-display-lg-mobile sm:text-headline-lg text-balance">
              {config.hero.headline}
            </h1>
            <p className="font-body text-body-md opacity-95 max-w-2xl">
              {config.hero.subheadline}
            </p>
            <div className="pt-gutter-xs">
              <a
                href={safeCtaHref}
                className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded font-label text-label-lg text-white"
                style={{ backgroundColor: config.palette.primary }}
              >
                {config.hero.ctaLabel}
              </a>
            </div>
          </div>
        </section>

        {/* About Section */}
        {config.about.body && (
          <section id="sec-about" className="px-gutter-lg max-w-4xl w-full mx-auto flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              {config.about.heading}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {config.about.body}
            </p>
          </section>
        )}

        {/* Items Section (Menu / Services / Courses / Packages) */}
        <section
          id="items"
          className="px-gutter-lg max-w-4xl w-full mx-auto flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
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

          {layoutStyle === "cards" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {config.itemsSection.items.map((item) => (
                <div
                  key={item.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-xs"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <h3 className="font-label text-label-lg text-light-on-surface">{item.name}</h3>
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums shrink-0">
                      {item.price}
                    </span>
                  </div>
                  {item.description && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {item.description}
                    </p>
                  )}
                  {item.duration && (
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {item.duration}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md divide-y divide-light-outline-variant">
              {config.itemsSection.items.map((item) => (
                <div
                  key={item.id}
                  className="p-gutter-md flex items-start justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-label text-label-lg text-light-on-surface">{item.name}</h3>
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
                  <span className="font-mono text-mono-sm text-light-on-surface tabular-nums shrink-0">
                    {item.price}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Gallery Section */}
        {config.gallery.length > 0 && (
          <section
            id="sec-gallery"
            className="px-gutter-lg max-w-4xl w-full mx-auto flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              {isBn ? "গ্যালারি" : "Gallery"}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm">
              {config.gallery.map((img) => (
                <img
                  key={img.id}
                  src={img.url}
                  alt={img.alt || config.hero.headline}
                  className="w-full h-36 object-cover rounded border border-light-outline-variant"
                />
              ))}
            </div>
          </section>
        )}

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
