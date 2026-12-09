import { BusinessCategory, ClassificationResponse, SupportedCategory } from "../types";

const CLASS_VOCAB: Record<SupportedCategory, Record<string, number>> = {
  restaurant: {
    restaurant: 4.0,
    bistro: 3.8,
    cafe: 3.2,
    bakery: 3.0,
    menu: 3.4,
    dinner: 2.6,
    lunch: 2.5,
    seafood: 3.0,
    kitchen: 2.6,
    food: 2.8,
    dining: 3.2,
    biryani: 3.6,
    burger: 3.0,
    pizza: 3.0,
    coffee: 2.5,
    dish: 2.4,
    chef: 2.6,
    wine: 2.2,
    takeaway: 2.5,
    sourdough: 2.8,
    grill: 2.6,
    steak: 2.8,
    halal: 2.0,
    catering: 2.2,
    khana: 2.8,
    kacchi: 3.5,
    রেস্টুরেন্ট: 4.0,
    খাবার: 3.2,
    মেনু: 3.4,
    বিরিয়ানি: 3.6,
  },
  salon: {
    salon: 4.2,
    spa: 3.6,
    haircut: 3.8,
    hair: 3.0,
    beauty: 3.4,
    parlor: 3.6,
    parlour: 3.6,
    bridal: 3.4,
    facial: 3.4,
    manicure: 3.5,
    pedicure: 3.5,
    barber: 3.8,
    barbershop: 4.0,
    grooming: 3.2,
    massage: 3.0,
    skincare: 3.2,
    makeup: 3.4,
    stylist: 3.0,
    nail: 2.8,
    waxing: 3.0,
    keratin: 3.4,
    সেলুন: 4.2,
    পার্লার: 3.6,
    মেকআপ: 3.4,
  },
  education: {
    tutor: 4.0,
    tutoring: 4.2,
    coaching: 3.8,
    academy: 3.5,
    school: 3.0,
    course: 3.0,
    courses: 3.0,
    ielts: 4.0,
    math: 3.2,
    physics: 3.2,
    chemistry: 3.2,
    english: 2.4,
    student: 2.8,
    students: 2.8,
    exam: 3.2,
    batch: 2.8,
    hsc: 3.8,
    ssc: 3.8,
    olevel: 3.8,
    alevel: 3.8,
    class: 2.4,
    classes: 2.6,
    mentor: 2.8,
    learning: 2.6,
    workshop: 2.4,
    bootcamp: 3.0,
    কোচিং: 4.0,
    টিউশন: 4.0,
    পড়াশোনা: 3.2,
  },
  cleaning: {
    cleaning: 4.2,
    clean: 3.0,
    cleaner: 3.8,
    cleaners: 3.8,
    maid: 3.4,
    housekeeping: 3.8,
    sanitize: 3.5,
    sanitization: 3.5,
    deepclean: 3.8,
    carpet: 3.0,
    sofa: 2.8,
    janitorial: 3.8,
    disinfect: 3.4,
    pest: 2.8,
    laundry: 2.6,
    homecare: 2.8,
    spotless: 2.8,
    wash: 2.2,
    পরিষ্কার: 4.0,
    ক্লিনিং: 4.2,
  },
  photography: {
    photography: 4.4,
    photographer: 4.4,
    photo: 3.2,
    photos: 3.2,
    portrait: 3.4,
    portraits: 3.4,
    wedding: 3.4,
    holud: 3.6,
    cinematography: 3.8,
    videography: 3.4,
    shoot: 3.0,
    photoshoot: 4.0,
    studio: 2.2,
    camera: 3.2,
    lens: 3.0,
    portfolio: 2.6,
    bridalshoot: 3.6,
    event: 2.0,
    ফটোগ্রাফি: 4.4,
    ছবি: 3.0,
  },
};

const NEGATION_RE = /\b(not a|no longer|never|except|without)\s+([a-z]+)/gi;
const ABSTENTION_THRESHOLD = 0.62;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

export function classifyBusiness(input: {
  name: string;
  description: string;
  extraText?: string;
}): ClassificationResponse {
  const combined = `${input.name} ${input.description} ${input.extraText ?? ""}`.trim();
  const tokens = tokenize(combined);

  // Detect simple negated words so negations do not falsely boost a class
  const negated = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = NEGATION_RE.exec(combined.toLowerCase())) !== null) {
    if (match[2]) negated.add(match[2]);
  }

  const rawScores: Record<BusinessCategory, number> = {
    restaurant: 0,
    salon: 0,
    education: 0,
    cleaning: 0,
    photography: 0,
    other: 1.4, // Prior logit for out-of-scope / vague briefs
  };

  for (const token of tokens) {
    if (negated.has(token)) continue;
    for (const cat of Object.keys(CLASS_VOCAB) as SupportedCategory[]) {
      const weight = CLASS_VOCAB[cat][token];
      if (weight) {
        rawScores[cat] += weight;
      }
    }
  }

  // Softmax with temperature scaling for calibrated probabilities
  const temp = 2.6;
  const categories = Object.keys(rawScores) as BusinessCategory[];
  const maxScore = Math.max(...categories.map((c) => rawScores[c]));
  const exps: Record<BusinessCategory, number> = {} as Record<BusinessCategory, number>;
  let sumExp = 0;

  for (const cat of categories) {
    const val = Math.exp((rawScores[cat] - maxScore) / temp);
    exps[cat] = val;
    sumExp += val;
  }

  const ranked = categories
    .map((category) => ({
      category,
      confidence: Number((exps[category] / sumExp).toFixed(2)),
    }))
    .sort((a, b) => b.confidence - a.confidence);

  const top = ranked[0];
  const alternatives = ranked.slice(1, 3);
  const abstain = top.category === "other" || top.confidence < ABSTENTION_THRESHOLD;

  return {
    category: top.category,
    confidence: top.confidence,
    alternatives,
    abstain,
    threshold: ABSTENTION_THRESHOLD,
    modelVersion: "tfidf-lr-v1.1",
  };
}
