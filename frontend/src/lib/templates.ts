import { TemplateDefinition } from "./types";

const IMG_RESTAURANT_1 =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80";
const IMG_RESTAURANT_2 =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80";
const IMG_RESTAURANT_3 =
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80";

const IMG_SALON_1 =
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80";
const IMG_SALON_2 =
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80";
const IMG_SALON_3 =
  "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1200&q=80";

const IMG_EDU_1 =
  "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80";
const IMG_EDU_2 =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80";
const IMG_EDU_3 =
  "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80";

const IMG_CLEAN_1 =
  "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&q=80";
const IMG_CLEAN_2 =
  "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=1200&q=80";
const IMG_CLEAN_3 =
  "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80";

const IMG_PHOTO_1 =
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80";
const IMG_PHOTO_2 =
  "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=1200&q=80";
const IMG_PHOTO_3 =
  "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80";

export const INITIAL_TEMPLATES: TemplateDefinition[] = [
  // ================= RESTAURANT (3 variants) =================
  {
    id: "tpl-rest-warm",
    slug: "warm-menu",
    name: "Warm Menu",
    category: "restaurant",
    variant: "Editorial Bistro",
    styleTags: ["warm-editorial", "classic-trust"],
    supportedSections: ["hero", "about", "menu", "gallery", "contact", "enquiry", "footer"],
    features: ["menu", "hours", "enquiries", "dining-story", "coastal-bistro"],
    languages: ["en", "bn"],
    summary:
      "Warm editorial restaurant layout built for fine dining, wood-fired bistros, and neighborhood kitchens with structured dinner menus and opening hours.",
    badgeText: "All 5 required sections",
    previewImage: IMG_RESTAURANT_1,
    palette: {
      primary: "#005C55",
      accent: "#7F4025",
      surface: "#F7FAF8",
      heroBg: "#2D3130",
      heroText: "#EEF1F0",
    },
    layoutStyle: "editorial",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-rest-bistro",
    slug: "clean-bistro",
    name: "Clean Bistro",
    category: "restaurant",
    variant: "Daylight Gallery",
    styleTags: ["clean-minimal", "gallery-first"],
    supportedSections: ["hero", "about", "menu", "gallery", "contact", "enquiry", "footer"],
    features: ["menu", "gallery", "hours", "enquiries", "cafe-bakery"],
    languages: ["en", "bn"],
    summary:
      "Clean daylight bistro and cafe template featuring crisp dish cards, photo gallery, and minimal typography for bakeries, coffee shops, and modern restaurants.",
    badgeText: "Gallery-first layout",
    previewImage: IMG_RESTAURANT_2,
    palette: {
      primary: "#0F766E",
      accent: "#466460",
      surface: "#FFFFFF",
      heroBg: "#181C1C",
      heroText: "#FFFFFF",
    },
    layoutStyle: "grid",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-rest-street",
    slug: "street-food",
    name: "Street Food",
    category: "restaurant",
    variant: "Quick Order",
    styleTags: ["bold-modern"],
    supportedSections: ["hero", "menu", "contact", "enquiry", "footer"],
    features: ["menu", "takeaway", "delivery", "hours", "enquiries"],
    languages: ["en", "bn"],
    summary:
      "High-contrast quick-scan menu layout tailored for street food, biryani houses, cloud kitchens, takeaway counters, and fast-casual spots.",
    badgeText: "High-contrast quick menu",
    previewImage: IMG_RESTAURANT_3,
    palette: {
      primary: "#7F4025",
      accent: "#005C55",
      surface: "#F7FAF8",
      heroBg: "#261A15",
      heroText: "#FFF8F5",
    },
    layoutStyle: "cards",
    version: "1.1.0",
    isActive: true,
  },

  // ================= SALON (3 variants) =================
  {
    id: "tpl-salon-calm",
    slug: "calm-studio-salon",
    name: "Calm Studio",
    category: "salon",
    variant: "Botanical Spa",
    styleTags: ["warm-editorial", "clean-minimal"],
    supportedSections: ["hero", "about", "services", "gallery", "contact", "enquiry", "footer"],
    features: ["services", "duration-pricing", "booking-enquiry", "hours"],
    languages: ["en", "bn"],
    summary:
      "Serene salon and spa template showcasing hair styling, skincare treatments, service durations, transparent pricing, and appointment requests.",
    badgeText: "Duration & pricing table",
    previewImage: IMG_SALON_1,
    palette: {
      primary: "#005C55",
      accent: "#9C573A",
      surface: "#F7FAF8",
      heroBg: "#1E2A28",
      heroText: "#EEF1F0",
    },
    layoutStyle: "editorial",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-salon-modern",
    slug: "atelier-beauty",
    name: "Atelier Beauty",
    category: "salon",
    variant: "Lookbook Grid",
    styleTags: ["gallery-first", "bold-modern"],
    supportedSections: ["hero", "services", "gallery", "contact", "enquiry", "footer"],
    features: ["services", "gallery", "bridal", "booking-enquiry"],
    languages: ["en", "bn"],
    summary:
      "Visual lookbook layout for bridal parlors, nail bars, and beauty studios highlighting portfolio transformations alongside service menus.",
    badgeText: "Bridal & lookbook focus",
    previewImage: IMG_SALON_2,
    palette: {
      primary: "#466460",
      accent: "#7F4025",
      surface: "#FFFFFF",
      heroBg: "#222424",
      heroText: "#FFFFFF",
    },
    layoutStyle: "grid",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-salon-barber",
    slug: "classic-barber",
    name: "Classic Grooming",
    category: "salon",
    variant: "Heritage Barbershop",
    styleTags: ["classic-trust"],
    supportedSections: ["hero", "about", "services", "contact", "enquiry", "footer"],
    features: ["services", "walk-in-hours", "booking-enquiry"],
    languages: ["en", "bn"],
    summary:
      "Direct, trustworthy barbershop and grooming studio layout with crisp haircut service lists, walk-in hours, and fast phone/location callouts.",
    badgeText: "Quick service list",
    previewImage: IMG_SALON_3,
    palette: {
      primary: "#181C1C",
      accent: "#005C55",
      surface: "#F7FAF8",
      heroBg: "#181C1C",
      heroText: "#EEF1F0",
    },
    layoutStyle: "cards",
    version: "1.1.0",
    isActive: true,
  },

  // ================= EDUCATION / TUTORING (3 variants) =================
  {
    id: "tpl-edu-academy",
    slug: "scholar-academy",
    name: "Scholar Academy",
    category: "education",
    variant: "Structured Coaching",
    styleTags: ["classic-trust", "clean-minimal"],
    supportedSections: ["hero", "about", "courses", "contact", "enquiry", "footer"],
    features: ["subjects", "levels", "online-offline-mode", "fee-info", "enquiries"],
    languages: ["en", "bn"],
    summary:
      "Clear academic layout for coaching centers, O/A-level tutors, IELTS prep, and HSC/SSC batches displaying subjects, levels, and enrollment enquiries.",
    badgeText: "Subjects & batch schedule",
    previewImage: IMG_EDU_1,
    palette: {
      primary: "#005C55",
      accent: "#466460",
      surface: "#F7FAF8",
      heroBg: "#173532",
      heroText: "#FFFFFF",
    },
    layoutStyle: "editorial",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-edu-mentor",
    slug: "personal-mentor",
    name: "Personal Mentor",
    category: "education",
    variant: "1-on-1 Tutor",
    styleTags: ["warm-editorial"],
    supportedSections: ["hero", "about", "courses", "testimonials", "contact", "enquiry", "footer"],
    features: ["subjects", "tutor-bio", "online-offline-mode", "enquiries"],
    languages: ["en", "bn"],
    summary:
      "Warm personal profile template for independent tutors, music teachers, and language instructors emphasizing credentials and student outcomes.",
    badgeText: "Tutor credentials focus",
    previewImage: IMG_EDU_2,
    palette: {
      primary: "#0F766E",
      accent: "#7F4025",
      surface: "#FFFFFF",
      heroBg: "#2D3130",
      heroText: "#EEF1F0",
    },
    layoutStyle: "grid",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-edu-skill",
    slug: "skill-bootcamp",
    name: "Skill Studio",
    category: "education",
    variant: "Modern Workshop",
    styleTags: ["bold-modern"],
    supportedSections: ["hero", "courses", "contact", "enquiry", "footer"],
    features: ["subjects", "levels", "online-offline-mode", "fee-info"],
    languages: ["en", "bn"],
    summary:
      "High-clarity curriculum card layout for coding workshops, design academies, and online skill institutes with clear track breakdowns.",
    badgeText: "Track cards layout",
    previewImage: IMG_EDU_3,
    palette: {
      primary: "#005C55",
      accent: "#15803D",
      surface: "#F7FAF8",
      heroBg: "#101414",
      heroText: "#E0E3E1",
    },
    layoutStyle: "cards",
    version: "1.1.0",
    isActive: true,
  },

  // ================= CLEANING (3 variants) =================
  {
    id: "tpl-clean-spark",
    slug: "fresh-home-clean",
    name: "Fresh Home",
    category: "cleaning",
    variant: "Residential Care",
    styleTags: ["clean-minimal", "classic-trust"],
    supportedSections: ["hero", "about", "services", "contact", "enquiry", "footer"],
    features: ["services", "service-areas", "quote-request", "enquiries"],
    languages: ["en", "bn"],
    summary:
      "Crisp residential cleaning layout highlighting deep cleaning, sofa/carpet care, covered neighborhoods, and transparent quote requests.",
    badgeText: "Service area & pricing",
    previewImage: IMG_CLEAN_1,
    palette: {
      primary: "#005C55",
      accent: "#0F766E",
      surface: "#F7FAF8",
      heroBg: "#173532",
      heroText: "#FFFFFF",
    },
    layoutStyle: "editorial",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-clean-pro",
    slug: "commercial-care",
    name: "Commercial Care",
    category: "cleaning",
    variant: "Office & Facility",
    styleTags: ["classic-trust", "bold-modern"],
    supportedSections: ["hero", "services", "contact", "enquiry", "footer"],
    features: ["services", "service-areas", "quote-request", "commercial"],
    languages: ["en", "bn"],
    summary:
      "Structured B2B cleaning and sanitization site for offices, clinics, and commercial facilities with service checklists and fast quote forms.",
    badgeText: "B2B quote workflow",
    previewImage: IMG_CLEAN_2,
    palette: {
      primary: "#466460",
      accent: "#005C55",
      surface: "#FFFFFF",
      heroBg: "#1E2424",
      heroText: "#EEF1F0",
    },
    layoutStyle: "cards",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-clean-eco",
    slug: "eco-shine",
    name: "Eco Shine",
    category: "cleaning",
    variant: "Green Home",
    styleTags: ["warm-editorial"],
    supportedSections: ["hero", "about", "services", "gallery", "contact", "enquiry", "footer"],
    features: ["services", "service-areas", "gallery", "eco-friendly"],
    languages: ["en", "bn"],
    summary:
      "Approachable eco-friendly home care layout emphasizing safe supplies, before-and-after results, and recurring home cleaning plans.",
    badgeText: "Eco & recurring care",
    previewImage: IMG_CLEAN_3,
    palette: {
      primary: "#15803D",
      accent: "#005C55",
      surface: "#F7FAF8",
      heroBg: "#143322",
      heroText: "#FFFFFF",
    },
    layoutStyle: "grid",
    version: "1.1.0",
    isActive: true,
  },

  // ================= PHOTOGRAPHY (3 variants) =================
  {
    id: "tpl-photo-lens",
    slug: "studio-folio",
    name: "Studio Folio",
    category: "photography",
    variant: "Editorial Portfolio",
    styleTags: ["gallery-first", "clean-minimal"],
    supportedSections: ["hero", "gallery", "packages", "about", "contact", "enquiry", "footer"],
    features: ["portfolio-gallery", "packages", "event-types", "enquiries"],
    languages: ["en", "bn"],
    summary:
      "Gallery-first wedding and portrait photography showcase with full-bleed portfolio grids, transparent packages, and event availability enquiries.",
    badgeText: "6+ photo portfolio grid",
    previewImage: IMG_PHOTO_1,
    palette: {
      primary: "#181C1C",
      accent: "#005C55",
      surface: "#FFFFFF",
      heroBg: "#101414",
      heroText: "#FFFFFF",
    },
    layoutStyle: "grid",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-photo-warm",
    slug: "storyteller-frames",
    name: "Storyteller Frames",
    category: "photography",
    variant: "Wedding & Events",
    styleTags: ["warm-editorial", "gallery-first"],
    supportedSections: ["hero", "about", "gallery", "packages", "contact", "enquiry", "footer"],
    features: ["portfolio-gallery", "packages", "event-types", "weddings"],
    languages: ["en", "bn"],
    summary:
      "Warm storytelling template for wedding, holud, and family photographers combining narrative copy, curated galleries, and clear package tiers.",
    badgeText: "Wedding & event packages",
    previewImage: IMG_PHOTO_2,
    palette: {
      primary: "#7F4025",
      accent: "#005C55",
      surface: "#F7FAF8",
      heroBg: "#2B2420",
      heroText: "#FFF8F5",
    },
    layoutStyle: "editorial",
    version: "1.1.0",
    isActive: true,
  },
  {
    id: "tpl-photo-commercial",
    slug: "commercial-lens",
    name: "Commercial Lens",
    category: "photography",
    variant: "Product & Brand",
    styleTags: ["bold-modern"],
    supportedSections: ["hero", "gallery", "packages", "contact", "enquiry", "footer"],
    features: ["portfolio-gallery", "packages", "event-types", "quote-request"],
    languages: ["en", "bn"],
    summary:
      "Crisp commercial photography portfolio for product shoots, food photography, and corporate events with quote-on-request briefs.",
    badgeText: "Commercial & brand focus",
    previewImage: IMG_PHOTO_3,
    palette: {
      primary: "#005C55",
      accent: "#181C1C",
      surface: "#F7FAF8",
      heroBg: "#181C1C",
      heroText: "#EEF1F0",
    },
    layoutStyle: "cards",
    version: "1.1.0",
    isActive: true,
  },
];

export function getTemplateById(id: string): TemplateDefinition | undefined {
  return INITIAL_TEMPLATES.find((t) => t.id === id || t.slug === id);
}
