"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  BusinessIntake,
  ClassificationResponse,
  IntakeItem,
  RecommendationItem,
  SiteLanguage,
  StylePreference,
  SupportedCategory,
} from "@/lib/types";

const CATEGORY_LABELS: Record<SupportedCategory, string> = {
  restaurant: "Restaurant & Bistro",
  salon: "Salon & Spa",
  education: "Education & Tutoring",
  cleaning: "Cleaning Services",
  photography: "Photography Studio",
};

const DEFAULT_MENU: IntakeItem[] = [
  { id: "m1", name: "Signature Kacchi Biryani", description: "Basmati rice, tender mutton, saffron", price: "BDT 420" },
  { id: "m2", name: "Beef Tehari", description: "Mustard oil spiced rice", price: "BDT 320" },
  { id: "m3", name: "Chicken Roast Platter", description: "Polao with shahi roast", price: "BDT 350" },
  { id: "m4", name: "Shahi Borhani", description: "Spiced yogurt drink", price: "BDT 90" },
  { id: "m5", name: "Firni Dessert Cup", description: "Slow-simmered saffron milk", price: "BDT 110" },
];

const DEFAULT_SERVICES: IntakeItem[] = [
  { id: "s1", name: "Signature Cut & Style", description: "Wash, trim & finish", duration: "45 min", price: "BDT 1,200" },
  { id: "s2", name: "Deep Clean / Facial", description: "Standard full treatment", duration: "60 min", price: "BDT 2,500" },
  { id: "s3", name: "Premium Care Package", description: "Complete deluxe session", duration: "90 min", price: "BDT 4,200" },
];

const DEFAULT_PACKAGES: IntakeItem[] = [
  { id: "p1", name: "Single Event Coverage", description: "2 photographers, 5 hours, 250 edited photos", price: "BDT 25,000" },
  { id: "p2", name: "Full Wedding Story", description: "3 photographers, 2 events, printed album", price: "BDT 58,000" },
];

export default function NewWebsiteWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 state
  const [selectedCategoryHint, setSelectedCategoryHint] = useState<SupportedCategory>("restaurant");
  const [businessName, setBusinessName] = useState("");
  const [language, setLanguage] = useState<SiteLanguage>("en");
  const [stylePreference, setStylePreference] = useState<StylePreference>("warm-editorial");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [hours, setHours] = useState("Daily, 11:00 AM – 10:30 PM");
  const [rightsConfirmed, setRightsConfirmed] = useState(true);

  // Category-specific fields
  const [items, setItems] = useState<IntakeItem[]>(DEFAULT_MENU);
  const [serviceAreas, setServiceAreas] = useState("Gulshan, Banani, Dhanmondi");
  const [subjects, setSubjects] = useState("Mathematics, Physics, Chemistry");
  const [levels, setLevels] = useState("O-Level, A-Level, HSC");
  const [mode, setMode] = useState<"online" | "offline" | "hybrid">("hybrid");
  const [feeNote, setFeeNote] = useState("BDT 4,500 / month");
  const [eventTypes, setEventTypes] = useState("Weddings, Holud, Portraits");

  // Step 2 & 3 state
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [classification, setClassification] = useState<ClassificationResponse | null>(null);
  const [confirmedCategory, setConfirmedCategory] = useState<SupportedCategory>("restaurant");
  const [categoryConfirmed, setCategoryConfirmed] = useState(false);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function handleCategoryHintChange(cat: SupportedCategory) {
    setSelectedCategoryHint(cat);
    if (cat === "restaurant") setItems(DEFAULT_MENU);
    else if (cat === "salon" || cat === "cleaning") setItems(DEFAULT_SERVICES);
    else if (cat === "photography") setItems(DEFAULT_PACKAGES);
  }

  function buildIntakePayload(): BusinessIntake {
    return {
      schemaVersion: "1.1",
      businessName,
      description,
      language,
      stylePreference,
      phone,
      address,
      hours,
      rightsConfirmed,
      menuItems: selectedCategoryHint === "restaurant" ? items : undefined,
      services:
        selectedCategoryHint === "salon" || selectedCategoryHint === "cleaning" ? items : undefined,
      serviceAreas: selectedCategoryHint === "cleaning" ? serviceAreas : undefined,
      subjects: selectedCategoryHint === "education" ? subjects : undefined,
      levels: selectedCategoryHint === "education" ? levels : undefined,
      mode: selectedCategoryHint === "education" ? mode : undefined,
      feeNote: selectedCategoryHint === "education" ? feeNote : undefined,
      eventTypes: selectedCategoryHint === "photography" ? eventTypes : undefined,
      packages: selectedCategoryHint === "photography" ? items : undefined,
    };
  }

  async function handleIntakeSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      const intake = buildIntakePayload();
      const bizRes = await fetch("/api/v1/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intake }),
      });
      if (bizRes.status === 401) {
        router.push("/login");
        return;
      }
      const bizData = await bizRes.json();
      if (!bizRes.ok) {
        setError(bizData.message || "Please check your intake form.");
        setFieldErrors(bizData.field_errors || {});
        return;
      }

      const createdBizId = bizData.business.id as string;
      setBusinessId(createdBizId);

      // Run AI-01 Classification
      const clsRes = await fetch("/api/v1/ai/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: businessName,
          description,
          extraText: items.map((i) => i.name).join(" "),
        }),
      });
      const clsData = (await clsRes.json()) as ClassificationResponse;
      setClassification(clsData);

      const initialCat: SupportedCategory =
        clsData.category !== "other" ? clsData.category : selectedCategoryHint;
      setConfirmedCategory(initialCat);
      setCategoryConfirmed(!clsData.abstain);

      // Run AI-02 Recommendation for initial category
      await fetchRecommendations(createdBizId, initialCat, intake);
      setStep(2);
    } catch {
      setError("Network error while saving business intake.");
    } finally {
      setBusy(false);
    }
  }

  async function fetchRecommendations(
    bizId: string,
    category: SupportedCategory,
    intakeOverride?: BusinessIntake
  ) {
    const recRes = await fetch("/api/v1/ai/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: bizId,
        category,
        intake: intakeOverride ?? buildIntakePayload(),
      }),
    });
    if (recRes.ok) {
      const recData = await recRes.json();
      setRecommendations(recData.recommendations || []);
      if (recData.recommendations?.[0]) {
        setSelectedTemplateId(recData.recommendations[0].template.id);
      }
    }
  }

  async function handleConfirmCategory(newCat: SupportedCategory) {
    setConfirmedCategory(newCat);
    setCategoryConfirmed(true);
    if (!businessId) return;

    await fetch(`/api/v1/businesses/${businessId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        confirmedCategory: newCat,
        ...(classification && classification.category !== newCat
          ? {
              classificationOverride: {
                predicted: classification.category,
                confirmed: newCat,
                confidence: classification.confidence,
              },
            }
          : {}),
      }),
    });

    await fetchRecommendations(businessId, newCat);
  }

  async function handleGenerateWebsite() {
    if (!businessId || !selectedTemplateId) return;
    setBusy(true);
    setError(null);
    try {
      // Ensure category is persisted on business
      await fetch(`/api/v1/businesses/${businessId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmedCategory }),
      });

      // Create draft website
      const siteRes = await fetch("/api/v1/websites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          templateId: selectedTemplateId,
        }),
      });
      const siteData = await siteRes.json();
      if (!siteRes.ok) {
        setError(siteData.message || "Could not create website.");
        return;
      }

      // Trigger AI-03 Generation job with Idempotency-Key
      const genRes = await fetch("/api/v1/ai/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": `gen-${siteData.website.id}-${selectedTemplateId}`,
        },
        body: JSON.stringify({
          websiteId: siteData.website.id,
          templateId: selectedTemplateId,
        }),
      });
      const genData = await genRes.json();
      if (!genRes.ok) {
        setError(genData.message || "AI generation failed.");
        return;
      }

      router.push(`/editor/${siteData.website.id}`);
    } catch {
      setError("Network error during website generation.");
    } finally {
      setBusy(false);
    }
  }

  function updateItem(idx: number, field: keyof IntakeItem, value: string) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it)));
  }

  function addItem() {
    setItems((prev) => [
      ...prev,
      { id: `item-${Date.now()}`, name: "", description: "", price: "" },
    ]);
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  const selectedRec = recommendations.find((r) => r.template.id === selectedTemplateId);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      {/* Wizard Contextual Top Bar */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-xl py-gutter-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Dashboard</span>
            </Link>
            <span className="text-light-outline-variant">/</span>
            <span className="font-headline text-headline-sm text-light-on-surface">
              {businessName || "New website"}
            </span>
          </div>

          <nav aria-label="Setup steps" className="flex items-center gap-gutter-xs flex-wrap">
            <span
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                step === 1
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-success-container text-on-success-container"
              }`}
            >
              1. Business
            </span>
            <span
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                step === 2
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface-container-low text-light-on-surface-variant"
              }`}
            >
              2. Analysis
            </span>
            <span
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                step === 2
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface-container-low text-light-on-surface-variant"
              }`}
            >
              3. Template
            </span>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md">
              4. Customize
            </span>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md">
              5. Publish
            </span>
          </nav>
        </div>
      </header>

      {/* STEP 1: BUSINESS INTAKE */}
      {step === 1 && (
        <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-primary">
              Step 1 of 5 · Business intake
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Enter your business facts
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Everything AI generates on your website will be strictly grounded in the verified
              details below. Prices, phone numbers, and hours are never invented.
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

          <form
            onSubmit={handleIntakeSubmit}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <h2 className="font-headline text-headline-sm text-light-on-surface pb-gutter-sm border-b border-light-outline-variant">
              Business profile &amp; contact
            </h2>

            {/* Category Intake Template Helper */}
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md text-light-on-surface">
                Intake form type (AI will independently verify your category next)
              </label>
              <div className="flex flex-wrap gap-gutter-xs">
                {(Object.keys(CATEGORY_LABELS) as SupportedCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryHintChange(cat)}
                    className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md border ${
                      selectedCategoryHint === cat
                        ? "bg-light-primary text-light-on-primary border-light-primary"
                        : "bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-light-primary"
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="biz-name" className="font-label text-label-md text-light-on-surface">
                  Business name *
                </label>
                <input
                  id="biz-name"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g., Spice Garden Kitchen"
                  className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
                />
                {fieldErrors.businessName && (
                  <span className="font-body text-body-sm text-light-error">
                    {fieldErrors.businessName}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="biz-lang" className="font-label text-label-md text-light-on-surface">
                  Site language
                </label>
                <select
                  id="biz-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as SiteLanguage)}
                  className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
                >
                  <option value="en">English</option>
                  <option value="bn">Bangla (বাংলা)</option>
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="biz-style"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Visual style
                </label>
                <select
                  id="biz-style"
                  value={stylePreference}
                  onChange={(e) => setStylePreference(e.target.value as StylePreference)}
                  className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
                >
                  <option value="warm-editorial">Warm Editorial</option>
                  <option value="clean-minimal">Clean Minimal</option>
                  <option value="bold-modern">Bold Modern</option>
                  <option value="classic-trust">Classic Trust</option>
                  <option value="gallery-first">Gallery First</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="biz-desc" className="font-label text-label-md text-light-on-surface">
                Short business description *
              </label>
              <textarea
                id="biz-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what your business offers, who you serve, and what makes it distinctive..."
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
              />
              {fieldErrors.description && (
                <span className="font-body text-body-sm text-light-error">
                  {fieldErrors.description}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="biz-phone" className="font-label text-label-md text-light-on-surface">
                  Phone *
                </label>
                <input
                  id="biz-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 1711-000111"
                  className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md tabular-nums"
                />
                {fieldErrors.phone && (
                  <span className="font-body text-body-sm text-light-error">
                    {fieldErrors.phone}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="biz-addr" className="font-label text-label-md text-light-on-surface">
                  Address or area *
                </label>
                <input
                  id="biz-addr"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Road 11, Banani, Dhaka"
                  className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="biz-hours" className="font-label text-label-md text-light-on-surface">
                  Opening hours
                </label>
                <input
                  id="biz-hours"
                  type="text"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md"
                />
              </div>
            </div>

            {/* Category-Specific Structured Fields (SRS Section 4.3) */}
            {selectedCategoryHint === "education" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Subjects (comma-separated) *</label>
                  <input
                    type="text"
                    value={subjects}
                    onChange={(e) => setSubjects(e.target.value)}
                    className="px-gutter-md py-gutter-sm border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Levels / Grades *</label>
                  <input
                    type="text"
                    value={levels}
                    onChange={(e) => setLevels(e.target.value)}
                    className="px-gutter-md py-gutter-sm border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Teaching mode</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as "online" | "offline" | "hybrid")}
                    className="px-gutter-md py-gutter-sm border border-light-outline-variant rounded font-body text-body-md"
                  >
                    <option value="hybrid">Hybrid (Online + In-person)</option>
                    <option value="online">Online only</option>
                    <option value="offline">In-person only</option>
                  </select>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Fee or fee-on-request</label>
                  <input
                    type="text"
                    value={feeNote}
                    onChange={(e) => setFeeNote(e.target.value)}
                    className="px-gutter-md py-gutter-sm border border-light-outline-variant rounded font-body text-body-md"
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                {selectedCategoryHint === "cleaning" && (
                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-md">Service areas *</label>
                    <input
                      type="text"
                      value={serviceAreas}
                      onChange={(e) => setServiceAreas(e.target.value)}
                      className="px-gutter-md py-gutter-sm border border-light-outline-variant rounded font-body text-body-md"
                    />
                  </div>
                )}
                {selectedCategoryHint === "photography" && (
                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-md">Event types *</label>
                    <input
                      type="text"
                      value={eventTypes}
                      onChange={(e) => setEventTypes(e.target.value)}
                      className="px-gutter-md py-gutter-sm border border-light-outline-variant rounded font-body text-body-md"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-gutter-md">
                  <div>
                    <h3 className="font-headline text-headline-sm text-light-on-surface">
                      {selectedCategoryHint === "restaurant"
                        ? `Menu items (${items.length})`
                        : selectedCategoryHint === "photography"
                          ? `Packages (${items.length})`
                          : `Services (${items.length})`}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {selectedCategoryHint === "restaurant"
                        ? "Minimum 5 items with verified prices required to publish."
                        : selectedCategoryHint === "photography"
                          ? "Minimum 2 packages required to publish."
                          : "Minimum 3 services required to publish."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addItem}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-label-md hover:bg-light-surface-container-low"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      add
                    </span>
                    <span>Add item</span>
                  </button>
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  {items.map((item, idx) => (
                    <div key={item.id} className="grid grid-cols-12 gap-gutter-sm items-center">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateItem(idx, "name", e.target.value)}
                        placeholder="Item name"
                        className="col-span-5 px-gutter-sm py-gutter-sm border border-light-outline-variant rounded font-body text-body-md"
                      />
                      <input
                        type="text"
                        value={item.description || ""}
                        onChange={(e) => updateItem(idx, "description", e.target.value)}
                        placeholder="Short note"
                        className="col-span-4 px-gutter-sm py-gutter-sm border border-light-outline-variant rounded font-body text-body-md"
                      />
                      <input
                        type="text"
                        value={item.price}
                        onChange={(e) => updateItem(idx, "price", e.target.value)}
                        placeholder="Price"
                        className="col-span-2 px-gutter-sm py-gutter-sm border border-light-outline-variant rounded font-body text-body-md tabular-nums text-right"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        aria-label="Remove item"
                        className="col-span-1 text-light-on-surface-variant hover:text-light-error flex justify-center"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Confirmation & Submit */}
            <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={rightsConfirmed}
                  onChange={(e) => setRightsConfirmed(e.target.checked)}
                  className="rounded border-light-outline text-light-primary focus:ring-light-primary"
                />
                <span className="font-body text-body-md text-light-on-surface">
                  I own the rights to the facts and images I upload
                </span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60"
              >
                <span>{busy ? "Analysing..." : "Save and analyse"}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>
          </form>
        </main>
      )}

      {/* STEP 2 & 3: AI ANALYSIS & TEMPLATE RECOMMENDATION */}
      {step === 2 && classification && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
          {error && (
            <div
              role="alert"
              className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container font-body text-body-md"
            >
              {error}
            </div>
          )}

          {/* Step 2: Detected Business Type Banner */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-wrap items-center justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm max-w-2xl">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-label text-label-md text-light-primary">
                  Detected business type ({classification.modelVersion})
                </span>
                <span
                  className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums ${
                    classification.abstain
                      ? "bg-warning-container text-on-warning-container"
                      : "bg-success-container text-on-success-container"
                  }`}
                >
                  {classification.abstain
                    ? `Abstained · Confidence ${classification.confidence}`
                    : `Confidence ${classification.confidence}`}
                </span>
              </div>

              <h1 className="font-headline text-headline-lg text-light-on-surface">
                {CATEGORY_LABELS[confirmedCategory]}
              </h1>

              <p className="font-body text-body-md text-light-on-surface-variant">
                {classification.abstain
                  ? `Confidence was below the ${classification.threshold} abstention threshold (or predicted Other). Please confirm or select your category below.`
                  : `Alternatives: ${classification.alternatives
                      .map((a) => `${a.category} (${a.confidence})`)
                      .join(", ")}.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <select
                aria-label="Override business category"
                value={confirmedCategory}
                onChange={(e) => handleConfirmCategory(e.target.value as SupportedCategory)}
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-label text-label-md text-light-on-surface"
              >
                {(Object.keys(CATEGORY_LABELS) as SupportedCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => handleConfirmCategory(confirmedCategory)}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg hover:bg-light-primary-container"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  check
                </span>
                <span>{categoryConfirmed ? "Category confirmed" : "Confirm category"}</span>
              </button>
            </div>
          </section>

          {/* Step 3: Recommended Templates */}
          <section className="flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Recommended templates
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Ranked by TF-IDF cosine similarity and style-tag match over eligible{" "}
                  {confirmedCategory} templates.
                </p>
              </div>
              {selectedRec && (
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Selected: <strong>{selectedRec.template.name}</strong>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {recommendations.map((rec) => {
                const isSelected = rec.template.id === selectedTemplateId;
                return (
                  <article
                    key={rec.template.id}
                    onClick={() => setSelectedTemplateId(rec.template.id)}
                    className={`h-full bg-light-surface-container-lowest rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md cursor-pointer transition-colors ${
                      isSelected
                        ? "border-2 border-light-primary"
                        : "border border-light-outline-variant hover:border-light-primary"
                    }`}
                  >
                    <div className="flex flex-col gap-gutter-md">
                      <div className="relative rounded overflow-hidden border border-light-outline-variant">
                        <img
                          src={rec.template.previewImage}
                          alt={`${rec.template.name} preview`}
                          className="w-full h-40 object-cover"
                        />
                        <span
                          className={`absolute top-2 right-2 px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums ${
                            isSelected
                              ? "bg-light-primary text-light-on-primary"
                              : "bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant"
                          }`}
                        >
                          {Math.round(rec.similarityScore * 100)}% similarity
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-gutter-sm">
                        <h3 className="font-headline text-headline-sm text-light-on-surface">
                          {rec.template.name}
                        </h3>
                        {isSelected && (
                          <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md">
                            Selected
                          </span>
                        )}
                      </div>

                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {rec.rationale}
                      </p>
                    </div>

                    <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center gap-gutter-xs text-light-primary font-label text-label-md">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        check_circle
                      </span>
                      <span>{rec.template.badgeText}</span>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-gutter-md">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-gutter-md py-gutter-sm border border-light-outline-variant bg-light-surface-container-lowest rounded font-label text-label-lg"
              >
                ← Back to intake
              </button>

              <button
                type="button"
                disabled={busy || !categoryConfirmed || !selectedTemplateId}
                onClick={handleGenerateWebsite}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md bg-light-primary text-light-on-primary rounded font-label text-label-lg hover:bg-light-primary-container disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  auto_awesome
                </span>
                <span>
                  {busy
                    ? "Generating & inspecting..."
                    : `Generate with ${selectedRec?.template.name ?? "Template"}`}
                </span>
              </button>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
