import { notFound } from "next/navigation";
import { Metadata } from "next";
import { INITIAL_TEMPLATES } from "@/lib/templates";
import { PublicSiteRenderer } from "@/components/PublicSiteRenderer";
import { SiteConfig, TemplateDefinition } from "@/lib/types";

function buildPreviewConfig(template: TemplateDefinition): SiteConfig {
  const itemsTypeMap: Record<
    TemplateDefinition["category"],
    "menu" | "services" | "courses" | "packages"
  > = {
    restaurant: "menu",
    salon: "services",
    education: "courses",
    cleaning: "services",
    photography: "packages",
  };

  const headingMap: Record<TemplateDefinition["category"], string> = {
    restaurant: "Signature Menu",
    salon: "Featured Treatments",
    education: "Programs & Courses",
    cleaning: "Cleaning Services",
    photography: "Photography Packages",
  };

  return {
    schemaVersion: "1.1",
    templateSlug: template.slug,
    locale: "en",
    palette: template.palette,
    hero: {
      headline: `${template.name} — ${template.variant}`,
      subheadline: template.summary,
      ctaLabel: "Send an enquiry",
      ctaHref: "#enquiry",
      imageUrl: template.previewImage,
      imageAlt: `${template.name} preview hero image`,
    },
    about: {
      heading: `About ${template.name}`,
      body: `${template.summary} Built with XenoSites AI fact-grounded template ${template.variant}.`,
    },
    itemsSection: {
      type: itemsTypeMap[template.category],
      heading: headingMap[template.category],
      subtitle: "Verified offerings structured from business intake.",
      items: [
        {
          id: `${template.id}-item-1`,
          name: "Signature Essential",
          description: "Core offering tailored for everyday customers.",
          price: "$29",
        },
        {
          id: `${template.id}-item-2`,
          name: "Premium Experience",
          description: "Comprehensive package with priority scheduling.",
          price: "$59",
        },
        {
          id: `${template.id}-item-3`,
          name: "Complete Custom Bundle",
          description: "Full-service option customized to your requirements.",
          price: "$99",
        },
      ],
    },
    gallery: [
      {
        id: `${template.id}-gal-1`,
        url: template.previewImage,
        alt: `${template.name} showcase photo`,
        rightsConfirmed: true,
      },
    ],
    contact: {
      heading: "Visit or Contact Us",
      phone: "+880 1711-000111",
      address: "House 14, Road 11, Banani, Dhaka",
      hours: "Sat–Thu 10:00 AM – 9:00 PM",
      email: "hello@xenosites.ai",
    },
    seo: {
      title: `${template.name} Template Preview — XenoSites AI`,
      description: template.summary,
    },
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const template = INITIAL_TEMPLATES.find((t) => t.id === id);
  if (!template) {
    return { title: "Template Not Found — XenoSites AI" };
  }
  return {
    title: `${template.name} Preview — XenoSites AI`,
    description: template.summary,
  };
}

export default async function TemplatePreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const template = INITIAL_TEMPLATES.find((t) => t.id === id);
  if (!template) {
    notFound();
  }

  const config = buildPreviewConfig(template);

  return (
    <div className="min-h-screen">
      <PublicSiteRenderer
        slug={`preview-${template.slug}`}
        config={config}
        layoutStyle={template.layoutStyle}
      />
    </div>
  );
}
