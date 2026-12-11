export type UserRole = "owner" | "admin";

export type BusinessCategory =
  | "restaurant"
  | "salon"
  | "education"
  | "cleaning"
  | "photography"
  | "other";

export type SupportedCategory = Exclude<BusinessCategory, "other">;

export type SiteLanguage = "en" | "bn";

export type StylePreference =
  | "warm-editorial"
  | "clean-minimal"
  | "bold-modern"
  | "classic-trust"
  | "gallery-first";

export type PlanTier = "basic" | "professional" | "premium";

export type SubscriptionStatus = "pending" | "active" | "failed" | "canceled" | "expired";

export type VersionStatus = "draft" | "validated" | "approved";

export type JobStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed_validation"
  | "failed_upstream";

export type AllowedSectionType =
  | "hero"
  | "about"
  | "menu"
  | "services"
  | "courses"
  | "packages"
  | "gallery"
  | "testimonials"
  | "contact"
  | "enquiry"
  | "footer";

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface IntakeItem {
  id: string;
  name: string;
  description?: string;
  price: string;
  duration?: string;
}

export interface IntakeGalleryImage {
  id: string;
  url: string;
  alt: string;
  rightsConfirmed: boolean;
}

export interface BusinessIntake {
  schemaVersion: string;
  businessName: string;
  description: string;
  language: SiteLanguage;
  stylePreference: StylePreference;
  phone: string;
  email?: string;
  address: string;
  hours: string;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    website?: string;
  };
  rightsConfirmed: boolean;
  // Category-specific structured facts (SRS Section 4.3)
  menuItems?: IntakeItem[]; // Restaurant: min 5
  services?: IntakeItem[]; // Salon / Cleaning: min 3
  serviceAreas?: string; // Cleaning
  subjects?: string; // Education
  levels?: string; // Education
  mode?: "online" | "offline" | "hybrid"; // Education
  feeNote?: string; // Education
  eventTypes?: string; // Photography
  packages?: IntakeItem[]; // Photography: min 2 or quote-on-request
  quoteOnRequest?: boolean;
  gallery?: IntakeGalleryImage[]; // Photography: min 6
}

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  confirmedCategory: SupportedCategory | null;
  classificationOverride?: {
    predicted: BusinessCategory;
    confirmed: SupportedCategory;
    confidence: number;
    overriddenAt: string;
  };
  language: SiteLanguage;
  intake: BusinessIntake;
  createdAt: string;
  updatedAt: string;
}

export interface TemplatePalette {
  primary: string;
  accent: string;
  surface: string;
  heroBg: string;
  heroText: string;
}

export interface TemplateDefinition {
  id: string;
  slug: string;
  name: string;
  category: SupportedCategory;
  variant: string;
  styleTags: StylePreference[];
  supportedSections: AllowedSectionType[];
  features: string[];
  languages: SiteLanguage[];
  summary: string;
  badgeText: string;
  previewImage: string;
  palette: TemplatePalette;
  layoutStyle: "editorial" | "grid" | "cards";
  version: string;
  isActive: boolean;
}

export interface SiteConfig {
  schemaVersion: string;
  templateSlug: string;
  locale: SiteLanguage;
  palette: TemplatePalette;
  designStyle?: {
    layout?: "editorial" | "grid" | "cards";
    fontPair?: "modern" | "serif" | "bold";
    showTrustBar?: boolean;
    showGallery?: boolean;
  };
  hero: {
    headline: string;
    subheadline: string;
    ctaLabel: string;
    ctaHref: string;
    imageUrl: string;
    imageAlt: string;
  };
  about: {
    heading: string;
    body: string;
  };
  itemsSection: {
    type: "menu" | "services" | "courses" | "packages";
    heading: string;
    subtitle: string;
    items: IntakeItem[];
    extraMeta?: Record<string, string>;
  };
  gallery: IntakeGalleryImage[];
  contact: {
    heading: string;
    phone: string;
    address: string;
    hours: string;
    email?: string;
    serviceAreas?: string;
  };
  seo: {
    title: string;
    description: string;
  };
}

export interface ValidationIssue {
  id: string;
  code: string;
  path: string;
  section: AllowedSectionType;
  severity: "blocking" | "advisory";
  message: string;
  suggestedFix: string;
  autoFixValue?: string;
  source: "deterministic" | "llm_reviewer";
}

export interface ValidationResult {
  passed: boolean;
  blockingCount: number;
  advisoryCount: number;
  checkedAt: string;
  issues: ValidationIssue[];
}

export interface WebsiteVersion {
  id: string;
  websiteId: string;
  revision: number;
  parentRevision: number | null;
  status: VersionStatus;
  schemaVersion: string;
  templateVersion: string;
  config: SiteConfig;
  validationResult: ValidationResult;
  createdBy: string;
  createdAt: string;
  approvedBy: string | null;
  approvedAt: string | null;
}

export interface Website {
  id: string;
  businessId: string;
  ownerId: string;
  slug: string;
  templateId: string;
  locale: SiteLanguage;
  publishedVersionId: string | null;
  isPublished: boolean;
  currentStep: number; // 1..5
  createdAt: string;
  updatedAt: string;
}

export interface GenerationJob {
  id: string;
  websiteId: string;
  idempotencyKey: string;
  status: JobStatus;
  resultVersionId: string | null;
  attempts: number;
  mode: "gemini" | "custom" | "openai" | "fact-grounded-local";
  errorMessage?: string;
  startedAt: string;
  finishedAt: string | null;
}

export interface AIGenerationLog {
  id: string;
  jobId: string | null;
  websiteId: string | null;
  kind: "classify" | "recommend" | "generate" | "inspect";
  model: string;
  promptVersion: string;
  schemaVersion: string;
  latencyMs: number;
  validationSummary?: string;
  sanitizedError?: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  businessId: string;
  ownerId: string;
  plan: PlanTier;
  status: SubscriptionStatus;
  periodStart: string;
  periodEnd: string;
  providerReference: string;
  isTestMode: true;
}

export interface PaymentRecord {
  id: string;
  subscriptionId: string;
  eventId: string;
  amountMinor: number;
  currency: string;
  status: "succeeded" | "failed" | "canceled";
  source: "test";
  createdAt: string;
}

export interface UsageEvent {
  id: string;
  businessId: string;
  kind: "generation";
  jobId: string;
  counted: boolean;
  periodKey: string;
  createdAt: string;
}

export interface Enquiry {
  id: string;
  websiteId: string;
  businessName: string;
  visitorName: string;
  contact: string;
  message: string;
  status: "unread" | "replied";
  createdAt: string;
}

export interface ClassificationResponse {
  category: BusinessCategory;
  confidence: number;
  alternatives: { category: BusinessCategory; confidence: number }[];
  abstain: boolean;
  threshold: number;
  modelVersion: string;
}

export interface RecommendationItem {
  template: TemplateDefinition;
  similarityScore: number;
  matchedAttributes: string[];
  rationale: string;
}

export interface RecommendationResponse {
  embeddingBackend: "tfidf-cosine-v1";
  recommendations: RecommendationItem[];
}

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  priceUsd: number;
  maxSites: number;
  maxGenerationsPerMonth: number;
  description: string;
  popular?: boolean;
}

export const PLAN_CATALOG: Record<PlanTier, PlanDefinition> = {
  basic: {
    id: "basic",
    name: "Basic",
    priceUsd: 9,
    maxSites: 1,
    maxGenerationsPerMonth: 5,
    description: "1 published site, 5 AI generations per month, quality inspector checks.",
  },
  professional: {
    id: "professional",
    name: "Professional",
    priceUsd: 29,
    maxSites: 3,
    maxGenerationsPerMonth: 20,
    description: "3 published sites, 20 AI generations per month, version history & priority templates.",
    popular: true,
  },
  premium: {
    id: "premium",
    name: "Premium",
    priceUsd: 49,
    maxSites: 10,
    maxGenerationsPerMonth: 50,
    description: "10 published sites, 50 AI generations per month, all 15 templates & custom slugs.",
  },
};

export interface ApiErrorBody {
  error_code: string;
  message: string;
  field_errors?: Record<string, string>;
  request_id: string;
}
