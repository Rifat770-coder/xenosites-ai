import { notFound } from "next/navigation";
import { Metadata } from "next";
import { fetchPublishedSnapshot } from "@/lib/backend";
import { getActiveSubscriptionForOwner, readDb } from "@/lib/store";
import { PublicSiteRenderer } from "@/components/PublicSiteRenderer";
import { SiteConfig } from "@/lib/types";

export const dynamic = "force-dynamic";

async function loadPublishedSite(slug: string): Promise<{
  config: SiteConfig;
  layoutStyle: "editorial" | "grid" | "cards";
} | null> {
  const db = readDb();
  const website = db.websites.find((w) => w.slug === slug && w.isPublished);
  if (website && website.publishedVersionId) {
    // Lazy plan expiry check on public read (SRS 10.2)
    const activeSub = getActiveSubscriptionForOwner(db, website.ownerId);
    if (activeSub) {
      const version = db.versions.find(
        (v) =>
          v.id === website.publishedVersionId &&
          v.websiteId === website.id &&
          v.status === "approved"
      );
      if (version) {
        const template = db.templates.find((t) => t.id === website.templateId);
        return {
          config: version.config,
          layoutStyle: template?.layoutStyle ?? "editorial",
        };
      }
    }
  }

  // Fallback for serverless multi-instance deployments (Vercel -> Render FastAPI + Postgres)
  const remote = await fetchPublishedSnapshot(slug);
  if (remote) {
    return {
      config: remote.config,
      layoutStyle: remote.layoutStyle ?? "editorial",
    };
  }

  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadPublishedSite(slug);
  if (!data) {
    return { title: "Site Not Found — XenoSites AI" };
  }
  return {
    title: data.config.seo.title,
    description: data.config.seo.description,
    openGraph: {
      title: data.config.seo.title,
      description: data.config.seo.description,
    },
  };
}

export default async function PublicSitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await loadPublishedSite(slug);
  if (!data) {
    notFound();
  }

  const { config, layoutStyle } = data;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: config.hero.headline,
    description: config.seo.description,
    telephone: config.contact.phone,
    address: config.contact.address,
    openingHours: config.contact.hours,
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PublicSiteRenderer slug={slug} config={config} layoutStyle={layoutStyle} />
    </div>
  );
}
