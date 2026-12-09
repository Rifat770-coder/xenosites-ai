import { describe, expect, it } from "vitest";
import { classifyBusiness } from "../ai/classifier";
import { recommendTemplates } from "../ai/recommender";
import { buildFactGroundedConfig } from "../ai/generator";
import { inspectWebsiteVersion, isSafeHref } from "../ai/inspector";
import { validateIntake } from "../intake-validation";
import {
  extractJsonObject,
  maskSecret,
  normalizeChatCompletionsUrl,
} from "../ai/provider";
import { INITIAL_TEMPLATES, getTemplateById } from "../templates";
import { BusinessIntake } from "../types";

const SAMPLE_RESTAURANT_INTAKE: BusinessIntake = {
  schemaVersion: "1.1",
  businessName: "Harbor Hearth Bistro",
  description: "Wood-fired coastal restaurant serving seafood and sourdough dinner menu.",
  language: "en",
  stylePreference: "warm-editorial",
  phone: "(207) 555-0148",
  address: "142 Commercial St, Portland, ME",
  hours: "Tue-Sun, 5:00 PM - 10:30 PM",
  rightsConfirmed: true,
  menuItems: [
    { id: "1", name: "Sourdough", price: "$9" },
    { id: "2", name: "Octopus", price: "$22" },
    { id: "3", name: "Halibut", price: "$34" },
    { id: "4", name: "Cavatelli", price: "$26" },
    { id: "5", name: "Olive Oil Cake", price: "$12" },
  ],
};

describe("AI-01 Business Classifier", () => {
  it("classifies a clear restaurant brief with high confidence", () => {
    const res = classifyBusiness({
      name: "Harbor Hearth Bistro",
      description: "Wood-fired seafood restaurant with dinner menu and wine",
    });
    expect(res.category).toBe("restaurant");
    expect(res.abstain).toBe(false);
    expect(res.confidence).toBeGreaterThanOrEqual(0.62);
  });

  it("abstains on out-of-scope or vague descriptions", () => {
    const res = classifyBusiness({
      name: "Apex Logistics",
      description: "Freight forwarding and warehouse pallet customs clearance",
    });
    expect(res.abstain).toBe(true);
    expect(res.category).toBe("other");
  });
});

describe("AI-02 Template Recommender", () => {
  it("returns only eligible templates matching the confirmed category", () => {
    const res = recommendTemplates({
      category: "salon",
      intake: { ...SAMPLE_RESTAURANT_INTAKE, stylePreference: "clean-minimal" },
      templates: INITIAL_TEMPLATES,
    });
    expect(res.recommendations.length).toBe(3);
    for (const item of res.recommendations) {
      expect(item.template.category).toBe("salon");
      expect(item.similarityScore).toBeGreaterThan(0);
      expect(item.similarityScore).toBeLessThanOrEqual(1);
    }
  });
});

describe("AI-03 & AI-04 Generator and Deterministic Quality Inspector", () => {
  it("generates a clean fact-grounded config that passes inspection", () => {
    const tpl = getTemplateById("tpl-rest-warm")!;
    const cfg = buildFactGroundedConfig({
      category: "restaurant",
      intake: SAMPLE_RESTAURANT_INTAKE,
      template: tpl,
    });
    const report = inspectWebsiteVersion({
      category: "restaurant",
      intake: SAMPLE_RESTAURANT_INTAKE,
      config: cfg,
      template: tpl,
    });
    expect(report.passed).toBe(true);
    expect(report.blockingCount).toBe(0);
  });

  it("blocks mismatched phone number and unsafe javascript: URL scheme", () => {
    const tpl = getTemplateById("tpl-rest-warm")!;
    const cfg = buildFactGroundedConfig({
      category: "restaurant",
      intake: SAMPLE_RESTAURANT_INTAKE,
      template: tpl,
    });
    cfg.contact.phone = "(207) 555-9999";
    cfg.hero.ctaHref = "javascript:alert(1)";

    const report = inspectWebsiteVersion({
      category: "restaurant",
      intake: SAMPLE_RESTAURANT_INTAKE,
      config: cfg,
      template: tpl,
    });
    expect(report.passed).toBe(false);
    expect(report.issues.some((i) => i.code === "FACT_PHONE_MISMATCH")).toBe(true);
    expect(report.issues.some((i) => i.code === "UNSAFE_URL_SCHEME")).toBe(true);
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("https://xenosites.ai")).toBe(true);
  });

  it("enforces category intake rules (min 5 menu items for restaurant)", () => {
    const bad = validateIntake(
      { ...SAMPLE_RESTAURANT_INTAKE, menuItems: [{ id: "1", name: "Soup", price: "$5" }] },
      "restaurant"
    );
    expect(bad.valid).toBe(false);
    expect(bad.fieldErrors.menuItems).toBeDefined();
  });
});

describe("Custom API LLM Provider Utilities", () => {
  it("normalizes OpenAI-compatible base URLs and masks secrets safely", () => {
    expect(normalizeChatCompletionsUrl("https://openrouter.ai/api/v1/")).toBe(
      "https://openrouter.ai/api/v1/chat/completions"
    );
    expect(
      normalizeChatCompletionsUrl("https://my-proxy.example.com/v1/chat/completions")
    ).toBe("https://my-proxy.example.com/v1/chat/completions");
    expect(maskSecret("sk-or-v1-1234567890abcdef")).toBe("sk-o••••cdef");
    expect(maskSecret("")).toBeNull();
  });

  it("extracts JSON from markdown-fenced LLM responses", () => {
    const parsed = extractJsonObject('```json\n{"heroSubheadline": "Fresh coastal dining"}\n```');
    expect(parsed.heroSubheadline).toBe("Fresh coastal dining");
  });
});
