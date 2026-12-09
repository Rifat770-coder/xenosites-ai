import {
  BusinessIntake,
  SiteConfig,
  SupportedCategory,
  TemplateDefinition,
  ValidationIssue,
  ValidationResult,
} from "../types";

const ALLOWED_SCHEMES = ["http:", "https:", "tel:", "mailto:"];

export function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return ALLOWED_SCHEMES.includes(parsed.protocol.toLowerCase());
  } catch {
    return false;
  }
}

export function normalizePhone(value: string): string {
  return value.replace(/[^0-9+]/g, "");
}

export function inspectWebsiteVersion(params: {
  category: SupportedCategory;
  intake: BusinessIntake;
  config: SiteConfig;
  template: TemplateDefinition;
}): ValidationResult {
  const { category, intake, config, template } = params;
  const issues: ValidationIssue[] = [];

  // 1. Schema version check
  if (config.schemaVersion !== "1.1") {
    issues.push({
      id: "schema-version",
      code: "SCHEMA_VERSION_MISMATCH",
      path: "schemaVersion",
      section: "hero",
      severity: "blocking",
      message: `Unexpected schema version "${config.schemaVersion}". Expected "1.1".`,
      suggestedFix: "Re-save draft using the latest schema version.",
      source: "deterministic",
    });
  }

  // 2. Fact preservation: Phone number must match intake exactly
  if (
    intake.phone.trim() &&
    normalizePhone(config.contact.phone) !== normalizePhone(intake.phone)
  ) {
    issues.push({
      id: "fact-phone-mismatch",
      code: "FACT_PHONE_MISMATCH",
      path: "contact.phone",
      section: "contact",
      severity: "blocking",
      message: `Phone number ${config.contact.phone || "(empty)"} differs from your intake value ${intake.phone}.`,
      suggestedFix: `Restore intake phone number (${intake.phone}).`,
      autoFixValue: intake.phone,
      source: "deterministic",
    });
  }

  // 3. Fact preservation: Address must not be empty or silently changed
  if (!config.contact.address.trim()) {
    issues.push({
      id: "missing-address",
      code: "REQUIRED_ADDRESS_MISSING",
      path: "contact.address",
      section: "contact",
      severity: "blocking",
      message: "Business address or area is missing in the Contact section.",
      suggestedFix: `Restore intake address (${intake.address}).`,
      autoFixValue: intake.address,
      source: "deterministic",
    });
  }

  // 4. Fact preservation: Opening hours
  if (
    (category === "restaurant" || category === "salon") &&
    !config.contact.hours.trim()
  ) {
    issues.push({
      id: "missing-hours",
      code: "REQUIRED_HOURS_MISSING",
      path: "contact.hours",
      section: "contact",
      severity: "blocking",
      message: "Opening hours are required for this business category.",
      suggestedFix: `Restore intake hours (${intake.hours}).`,
      autoFixValue: intake.hours,
      source: "deterministic",
    });
  }

  // 5. Category-specific required item counts & exact price preservation (SRS 4.3)
  if (category === "restaurant") {
    if (config.itemsSection.items.length < 5) {
      issues.push({
        id: "restaurant-min-menu",
        code: "MIN_MENU_ITEMS",
        path: "itemsSection.items",
        section: "menu",
        severity: "blocking",
        message: `Restaurant sites require at least 5 menu items (currently ${config.itemsSection.items.length}).`,
        suggestedFix: "Add at least 5 menu items with verified prices.",
        source: "deterministic",
      });
    }
    const intakePriceMap = new Map(
      (intake.menuItems ?? []).map((i) => [i.name.trim().toLowerCase(), i.price.trim()])
    );
    for (const item of config.itemsSection.items) {
      const expected = intakePriceMap.get(item.name.trim().toLowerCase());
      if (expected && item.price.trim() !== expected) {
        issues.push({
          id: `price-mismatch-${item.id}`,
          code: "FACT_PRICE_MISMATCH",
          path: `itemsSection.items.${item.id}.price`,
          section: "menu",
          severity: "blocking",
          message: `Price for "${item.name}" is ${item.price} instead of intake price ${expected}.`,
          suggestedFix: `Restore verified price ${expected}.`,
          autoFixValue: expected,
          source: "deterministic",
        });
      }
    }
  }

  if (category === "salon" || category === "cleaning") {
    if (config.itemsSection.items.length < 3) {
      issues.push({
        id: "min-services",
        code: "MIN_SERVICES_REQUIRED",
        path: "itemsSection.items",
        section: "services",
        severity: "blocking",
        message: `${category === "salon" ? "Salon" : "Cleaning"} sites require at least 3 services.`,
        suggestedFix: "Add at least 3 services in your intake or editor.",
        source: "deterministic",
      });
    }
  }

  if (category === "photography" && !intake.quoteOnRequest) {
    if (config.itemsSection.items.length < 2) {
      issues.push({
        id: "photo-min-packages",
        code: "MIN_PACKAGES_REQUIRED",
        path: "itemsSection.items",
        section: "packages",
        severity: "blocking",
        message: "Photography sites require at least 2 packages (or quote-on-request mode).",
        suggestedFix: "Add at least 2 photography packages.",
        source: "deterministic",
      });
    }
  }

  // 6. Link scheme allowlist (blocks javascript: and data:)
  if (!isSafeHref(config.hero.ctaHref)) {
    issues.push({
      id: "unsafe-cta-href",
      code: "UNSAFE_URL_SCHEME",
      path: "hero.ctaHref",
      section: "hero",
      severity: "blocking",
      message: `CTA link "${config.hero.ctaHref}" uses an unsupported or unsafe URL scheme.`,
      suggestedFix: "Use an internal anchor (#menu, #enquiry) or https://, tel:, mailto: link.",
      autoFixValue: "#enquiry",
      source: "deterministic",
    });
  }

  // 7. Template compatibility
  if (!template.supportedSections.includes(config.itemsSection.type)) {
    issues.push({
      id: "incompatible-section",
      code: "TEMPLATE_SECTION_INCOMPATIBLE",
      path: "itemsSection.type",
      section: config.itemsSection.type,
      severity: "blocking",
      message: `Template "${template.name}" does not support section "${config.itemsSection.type}".`,
      suggestedFix: "Select a compatible template for your business category.",
      source: "deterministic",
    });
  }

  // 8. Asset alt text check
  if (!config.hero.imageAlt.trim()) {
    issues.push({
      id: "missing-hero-alt",
      code: "MISSING_ALT_TEXT",
      path: "hero.imageAlt",
      section: "hero",
      severity: "blocking",
      message: "Hero image is missing alt text for accessibility.",
      suggestedFix: `Add descriptive alt text for ${intake.businessName}.`,
      autoFixValue: `${intake.businessName} featured showcase`,
      source: "deterministic",
    });
  }

  config.gallery.forEach((img, idx) => {
    if (!img.alt.trim()) {
      issues.push({
        id: `gallery-alt-${idx}`,
        code: "GALLERY_MISSING_ALT",
        path: `gallery.${idx}.alt`,
        section: "gallery",
        severity: "advisory",
        message: `Gallery image ${idx + 1} has no alt text. Add a short description for accessibility.`,
        suggestedFix: `Describe gallery image ${idx + 1}.`,
        source: "deterministic",
      });
    }
  });

  // 9. Advisory reviewer checks (copy length & clarity)
  if (config.hero.subheadline.length > 120) {
    issues.push({
      id: "hero-subheadline-length",
      code: "ADVISORY_HERO_LENGTH",
      path: "hero.subheadline",
      section: "hero",
      severity: "advisory",
      message: `Hero description is ${config.hero.subheadline.length} characters; keeping under 120 characters fits cleaner on 375px mobile.`,
      suggestedFix: "Tighten the hero summary to one concise sentence.",
      source: "llm_reviewer",
    });
  }

  const blockingCount = issues.filter((i) => i.severity === "blocking").length;
  const advisoryCount = issues.filter((i) => i.severity === "advisory").length;

  return {
    passed: blockingCount === 0,
    blockingCount,
    advisoryCount,
    checkedAt: new Date().toISOString(),
    issues,
  };
}
