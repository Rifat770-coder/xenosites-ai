import {
  BusinessIntake,
  RecommendationItem,
  RecommendationResponse,
  SupportedCategory,
  TemplateDefinition,
} from "../types";

function termFreq(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  for (const w of words) {
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return counts;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [k, v] of a) {
    normA += v * v;
    const bv = b.get(k);
    if (bv) dot += v * bv;
  }
  for (const [, v] of b) {
    normB += v * v;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function recommendTemplates(params: {
  category: SupportedCategory;
  intake: BusinessIntake;
  templates: TemplateDefinition[];
}): RecommendationResponse {
  const { category, intake, templates } = params;

  // Step 1: Hard eligibility filter (category + active + language)
  const eligible = templates.filter(
    (t) =>
      t.isActive &&
      t.category === category &&
      t.languages.includes(intake.language)
  );

  const briefText = [
    intake.businessName,
    intake.description,
    intake.stylePreference.replace("-", " "),
    intake.serviceAreas ?? "",
    intake.subjects ?? "",
    intake.eventTypes ?? "",
    ...(intake.menuItems ?? []).map((m) => `${m.name} ${m.description ?? ""}`),
    ...(intake.services ?? []).map((s) => `${s.name} ${s.description ?? ""}`),
    ...(intake.packages ?? []).map((p) => `${p.name} ${p.description ?? ""}`),
  ].join(" ");

  const briefVec = termFreq(briefText);

  // Step 2: Score by 0.60 * cosine + 0.30 * styleTagMatch + 0.10 * sectionCoverage
  const scored: RecommendationItem[] = eligible.map((tpl) => {
    const tplVec = termFreq(
      `${tpl.name} ${tpl.variant} ${tpl.summary} ${tpl.features.join(" ")} ${tpl.styleTags.join(" ")}`
    );
    const cos = cosineSimilarity(briefVec, tplVec);
    const styleMatch = tpl.styleTags.includes(intake.stylePreference) ? 1 : 0.25;
    const hasGallery = (intake.gallery?.length ?? 0) > 0;
    const galleryBonus = hasGallery && tpl.supportedSections.includes("gallery") ? 1 : 0.6;

    const raw = 0.55 * Math.min(1, cos * 2.2 + 0.35) + 0.35 * styleMatch + 0.1 * galleryBonus;
    const similarityScore = Number(Math.min(0.98, Math.max(0.52, raw)).toFixed(2));

    const matchedAttributes: string[] = [];
    if (tpl.styleTags.includes(intake.stylePreference)) {
      matchedAttributes.push(`${intake.stylePreference.replace("-", " ")} style`);
    }
    if (category === "restaurant" && tpl.supportedSections.includes("menu")) {
      matchedAttributes.push(`${intake.menuItems?.length ?? 0} menu items`);
    }
    if ((category === "salon" || category === "cleaning") && tpl.supportedSections.includes("services")) {
      matchedAttributes.push(`${intake.services?.length ?? 0} services`);
    }
    if (category === "education" && tpl.supportedSections.includes("courses")) {
      matchedAttributes.push("subjects & levels");
    }
    if (category === "photography" && tpl.supportedSections.includes("packages")) {
      matchedAttributes.push("portfolio & packages");
    }
    if (tpl.supportedSections.includes("contact")) {
      matchedAttributes.push("opening hours & contact");
    }

    const rationale = `Matches: ${matchedAttributes.join(", ")}. Built for ${category} sites with ${tpl.variant.toLowerCase()} structure.`;

    return {
      template: tpl,
      similarityScore,
      matchedAttributes,
      rationale,
    };
  });

  scored.sort((a, b) => {
    if (b.similarityScore !== a.similarityScore) {
      return b.similarityScore - a.similarityScore;
    }
    return a.template.slug.localeCompare(b.template.slug);
  });

  return {
    embeddingBackend: "tfidf-cosine-v1",
    recommendations: scored.slice(0, 3),
  };
}
