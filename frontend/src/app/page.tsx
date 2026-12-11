import Link from "next/link";
import { INITIAL_TEMPLATES } from "@/lib/templates";
import { PLAN_CATALOG } from "@/lib/types";

export default function LandingPage() {
  const featuredTemplates = [
    INITIAL_TEMPLATES.find((t) => t.slug === "warm-menu")!,
    INITIAL_TEMPLATES.find((t) => t.slug === "calm-studio-salon")!,
    INITIAL_TEMPLATES.find((t) => t.slug === "scholar-academy")!,
    INITIAL_TEMPLATES.find((t) => t.slug === "fresh-home-clean")!,
    INITIAL_TEMPLATES.find((t) => t.slug === "studio-folio")!,
  ];

  const plans = [PLAN_CATALOG.basic, PLAN_CATALOG.professional, PLAN_CATALOG.premium];

  return (
    <div id="top" className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Marketing Top Navigation */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-lg">
          <Link href="/" className="flex items-center gap-gutter-sm">
            <div className="w-8 h-8 rounded bg-light-primary flex items-center justify-center text-light-on-primary">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                deployed_code
              </span>
            </div>
            <span className="font-headline text-headline-sm text-light-on-surface">
              XenoSites AI
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-xl">
            <a
              href="#how-it-works"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              How it works
            </a>
            <a
              href="#templates"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              Templates
            </a>
            <a
              href="#sample-sites"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              Sample sites
            </a>
            <a
              href="#pricing"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-gutter-md">
            <Link
              href="/login"
              className="font-label text-label-lg text-light-on-surface hover:text-light-primary transition-colors duration-state-change"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container"
            >
              Start free
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                verified_user
              </span>
              <span className="font-label text-label-md">Fact-grounded AI website builder</span>
            </div>

            <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-on-surface text-balance">
              A real website for your business, checked before it goes live.
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
              Enter your menu, hours, and services. XenoSites AI classifies your business, ranks
              compatible templates, writes copy strictly from your verified facts, and flags any
              discrepancies before you publish.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container"
              >
                <span>Build my website</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>

              <a
                href="#sample-sites"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low"
              >
                See sample sites
              </a>
            </div>
          </div>

          {/* Live Generated Site Preview Mockup */}
          <div className="lg:col-span-6">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-md pb-gutter-sm border-b border-light-outline-variant">
                <div className="flex items-center gap-gutter-xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" />
                  <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" />
                  <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" />
                </div>
                <Link
                  href="/s/harbor-hearth"
                  className="font-mono text-mono-sm text-light-primary bg-light-surface-container-low px-gutter-md py-gutter-xs rounded-full hover:underline"
                >
                  xenosites.ai/s/harbor-hearth
                </Link>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md">
                  Verified
                </span>
              </div>

              <div className="relative rounded-md overflow-hidden border border-light-outline-variant">
                <img
                  src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80"
                  alt="Harbor Hearth Bistro dining room"
                  className="w-full h-56 object-cover"
                />
                <div className="p-gutter-lg bg-light-inverse-surface text-light-inverse-on-surface flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <h2 className="font-headline text-headline-md">Harbor Hearth Bistro</h2>
                    <span className="font-mono text-mono-sm text-light-inverse-primary">
                      Rev 3 · Live
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-inverse-on-surface">
                    Wood-fired coastal dining in Portland. Open Tue–Sun, 5:00 PM – 10:30 PM.
                  </p>
                  <div className="pt-gutter-xs">
                    <Link
                      href="/s/harbor-hearth"
                      className="inline-flex items-center px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
                    >
                      Open live site
                    </Link>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-gutter-sm">
                <div className="bg-light-surface-container-low rounded p-gutter-sm flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-title-md text-success" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="font-label text-label-md text-light-on-surface">
                    Hours verified
                  </span>
                </div>
                <div className="bg-light-surface-container-low rounded p-gutter-sm flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-title-md text-success" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="font-label text-label-md text-light-on-surface">
                    5 menu prices
                  </span>
                </div>
                <div className="bg-light-surface-container-low rounded p-gutter-sm flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-title-md text-success" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="font-label text-label-md text-light-on-surface">
                    Phone matched
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="bg-light-surface-container-low border-y border-light-outline-variant py-section"
        >
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl flex flex-col gap-gutter-xl">
            <div className="flex flex-col gap-gutter-xs max-w-2xl">
              <h2 className="font-headline text-headline-lg text-light-on-surface">How it works</h2>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                Four structured steps from raw business facts to a verified, published website.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
              {[
                {
                  step: "Step 1 · Intake",
                  title: "Tell us the facts",
                  desc: "Enter your menu, services, hours, and contact details using category-specific structured forms.",
                },
                {
                  step: "Step 2 · Analysis",
                  title: "AI ranks templates",
                  desc: "Detects your business category with a calibrated confidence score and ranks matching layouts.",
                },
                {
                  step: "Step 3 · Inspect",
                  title: "Generate & check",
                  desc: "Copy is written strictly from your facts, then scanned for mismatched phones, prices, or missing alt text.",
                },
                {
                  step: "Step 4 · Publish",
                  title: "Approve & go live",
                  desc: "Edit sections freely, approve a clean immutable revision, and publish to your public link.",
                },
              ].map((item) => (
                <article
                  key={item.step}
                  className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <span className="font-label text-label-md text-light-primary">{item.step}</span>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {item.desc}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Templates Showcase (5 Categories, 15 Variants) */}
        <section
          id="templates"
          className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-section flex flex-col gap-gutter-xl"
        >
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs max-w-2xl">
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                15 purpose-built templates across 5 categories
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Every template is built from allowlisted, accessible components—three distinct
                variants each for Restaurant, Salon, Education, Cleaning, and Photography.
              </p>
            </div>
            <Link
              href="/login"
              className="font-label text-label-lg text-light-primary hover:underline"
            >
              Explore all 15 in workspace →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-stretch">
            {featuredTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <img
                    src={tpl.previewImage}
                    alt={`${tpl.name} template preview`}
                    className="w-full h-32 object-cover"
                  />
                  <div className="p-gutter-md flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm uppercase text-light-primary">
                      {tpl.category}
                    </span>
                    <h3 className="font-headline text-headline-sm text-light-on-surface">
                      {tpl.name}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {tpl.variant}
                    </p>
                  </div>
                </div>
                <div className="px-gutter-md pb-gutter-md pt-gutter-xs border-t border-light-outline-variant flex items-center justify-between gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    3 variants
                  </span>
                  <Link
                    href={`/templates/${tpl.id}`}
                    className="font-label text-label-md text-light-primary hover:underline"
                  >
                    Preview →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Live Sample Sites (FR-01: links to two live sample sites) */}
        <section
          id="sample-sites"
          className="bg-light-surface-container-low border-y border-light-outline-variant py-section"
        >
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl flex flex-col gap-gutter-xl">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                Live sample sites
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Published immutable snapshots served directly from XenoSites AI with working visitor
                enquiry forms.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
                <div className="flex items-start justify-between gap-gutter-md">
                  <div>
                    <span className="font-label text-label-md text-light-primary">
                      Restaurant · Warm Menu
                    </span>
                    <h3 className="font-headline text-headline-md text-light-on-surface mt-1">
                      Harbor Hearth Bistro
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                      5 verified menu items, Portland waterfront hours, and dining enquiry form.
                    </p>
                  </div>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0">
                    Published
                  </span>
                </div>
                <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    /s/harbor-hearth
                  </span>
                  <Link
                    href="/s/harbor-hearth"
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg hover:bg-light-primary-container"
                  >
                    <span>Visit live site</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      open_in_new
                    </span>
                  </Link>
                </div>
              </article>

              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
                <div className="flex items-start justify-between gap-gutter-md">
                  <div>
                    <span className="font-label text-label-md text-light-primary">
                      Salon &amp; Spa · Calm Studio
                    </span>
                    <h3 className="font-headline text-headline-md text-light-on-surface mt-1">
                      Aura Salon &amp; Botanical Spa
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                      Dhanmondi hair &amp; skincare studio with BDT service durations and booking
                      enquiry form.
                    </p>
                  </div>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0">
                    Published
                  </span>
                </div>
                <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    /s/aura-salon-dhaka
                  </span>
                  <Link
                    href="/s/aura-salon-dhaka"
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg hover:bg-light-primary-container"
                  >
                    <span>Visit live site</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      open_in_new
                    </span>
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section
          id="pricing"
          className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-section flex flex-col gap-gutter-xl"
        >
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg text-light-on-surface">Plans</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Build and preview drafts free. Activate a test plan when you are ready to publish.
              </p>
            </div>
            <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
              TEST MODE: no real payments are taken
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {plans.map((plan) => (
              <article
                key={plan.id}
                className={`h-full bg-light-surface-container-lowest rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-lg ${
                  plan.popular
                    ? "border-2 border-light-primary"
                    : "border border-light-outline-variant"
                }`}
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <h3 className="font-headline text-headline-sm text-light-on-surface">
                      {plan.name}
                    </h3>
                    {plan.popular && (
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                        Most popular
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-gutter-xs">
                    <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                      ${plan.priceUsd}
                    </span>
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      /month
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {plan.description}
                  </p>
                </div>
                <Link
                  href="/signup"
                  className={`w-full text-center px-gutter-md py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ${
                    plan.popular
                      ? "bg-light-primary text-light-on-primary hover:bg-light-primary-container"
                      : "bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low"
                  }`}
                >
                  Choose {plan.name}
                </Link>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant bg-light-surface-container-lowest py-gutter-lg">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            © 2026 XenoSites AI. Built for local businesses.
          </span>
          <div className="flex items-center gap-gutter-lg">
            <Link
              href="/s/harbor-hearth"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Sample: Restaurant
            </Link>
            <Link
              href="/s/aura-salon-dhaka"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Sample: Salon
            </Link>
            <Link
              href="/admin"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Admin console
            </Link>
            <a
              href="https://xenosites-ai.onrender.com/docs"
              target="_blank"
              rel="noreferrer"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Backend API Docs ↗
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
