import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getActiveSubscriptionForOwner, readDb } from "@/lib/store";
import { PublicSiteRenderer } from "@/components/PublicSiteRenderer";

export const dynamic = "force-dynamic";

function loadPublishedSite(slug: string) {
  const db = readDb();
  const website = db.websites.find((w) => w.slug === slug && w.isPublished);
  if (!website || !website.publishedVersionId) return null;

  // Lazy plan expiry check on public read (SRS 10.2)
  const activeSub = getActiveSubscriptionForOwner(db, website.ownerId);
  if (!activeSub) return null;

  const version = db.versions.find(
    (v) =>
      v.id === website.publishedVersionId &&
      v.websiteId === website.id &&
      v.status === "approved"
  );
  if (!version) return null;

  const template = db.templates.find((t) => t.id === website.templateId);
  return { website, version, template };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = loadPublishedSite(slug);
  if (!data) {
    return { title: "Site Not Found — XenoSites AI" };
  }
  return {
    title: data.version.config.seo.title,
    description: data.version.config.seo.description,
    openGraph: {
      title: data.version.config.seo.title,
      description: data.version.config.seo.description,
    },
  };
}

export default async function PublicSitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = loadPublishedSite(slug);
  if (!data) {
    notFound();
  }

  const { version, template } = data;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: version.config.hero.headline,
    description: version.config.seo.description,
    telephone: version.config.contact.phone,
    address: version.config.contact.address,
    openingHours: version.config.contact.hours,
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicSiteRenderer
        slug={slug}
        config={version.config}
        layoutStyle={template?.layoutStyle ?? "editorial"}
      />
    </div>
  );
}
