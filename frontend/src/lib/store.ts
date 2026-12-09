import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  AIGenerationLog,
  Business,
  Enquiry,
  GenerationJob,
  PaymentRecord,
  Subscription,
  TemplateDefinition,
  UsageEvent,
  User,
  Website,
  WebsiteVersion,
} from "./types";
import { INITIAL_TEMPLATES, getTemplateById } from "./templates";
import { hashPassword } from "./auth";
import { buildFactGroundedConfig } from "./ai/generator";
import { inspectWebsiteVersion } from "./ai/inspector";

export interface DatabaseState {
  users: User[];
  businesses: Business[];
  templates: TemplateDefinition[];
  websites: Website[];
  versions: WebsiteVersion[];
  jobs: GenerationJob[];
  logs: AIGenerationLog[];
  subscriptions: Subscription[];
  payments: PaymentRecord[];
  usageEvents: UsageEvent[];
  enquiries: Enquiry[];
  rateLimits: Record<string, { count: number; resetAt: number }>;
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "xenosites-data")
  : path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function createSeedState(): DatabaseState {
  const now = new Date();
  const isoNow = now.toISOString();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const periodKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

  const owner1: User = {
    id: "usr-elena",
    email: "elena@harborhearth.co",
    name: "Elena Vance",
    passwordHash: hashPassword("password123"),
    role: "owner",
    createdAt: isoNow,
  };

  const owner2: User = {
    id: "usr-rafiq",
    email: "rafiq@dhakaclean.bd",
    name: "Rafiq Hasan",
    passwordHash: hashPassword("password123"),
    role: "owner",
    createdAt: isoNow,
  };

  const admin: User = {
    id: "usr-admin",
    email: "admin@xenosites.ai",
    name: "Arif Rahman",
    passwordHash: hashPassword("admin123"),
    role: "admin",
    createdAt: isoNow,
  };

  // Business 1: Harbor Hearth Bistro (Restaurant)
  const bizHarbor: Business = {
    id: "biz-harbor",
    ownerId: owner1.id,
    name: "Harbor Hearth Bistro",
    description:
      "Wood-fired coastal bistro serving seasonal Maine seafood, sourdough flatbreads, and natural wines on Portland's waterfront.",
    confirmedCategory: "restaurant",
    language: "en",
    intake: {
      schemaVersion: "1.1",
      businessName: "Harbor Hearth Bistro",
      description:
        "Wood-fired coastal bistro serving seasonal Maine seafood, sourdough flatbreads, and natural wines on Portland's waterfront.",
      language: "en",
      stylePreference: "warm-editorial",
      phone: "(207) 555-0148",
      email: "hello@harborhearth.co",
      address: "142 Commercial St, Portland, ME",
      hours: "Tue–Sun, 5:00 PM – 10:30 PM",
      rightsConfirmed: true,
      menuItems: [
        {
          id: "m1",
          name: "Wood-Fired Sourdough & Cultured Butter",
          description: "Sea salt flakes, roasted garlic",
          price: "$9",
        },
        {
          id: "m2",
          name: "Charred Maine Octopus",
          description: "Herb gremolata, fingerling potatoes",
          price: "$22",
        },
        {
          id: "m3",
          name: "Pan-Roasted Atlantic Halibut",
          description: "Fennel broth, charred lemon",
          price: "$34",
        },
        {
          id: "m4",
          name: "Smoked Ricotta Cavatelli",
          description: "Wild mushrooms, aged pecorino",
          price: "$26",
        },
        {
          id: "m5",
          name: "Warm Maple Olive Oil Cake",
          description: "Whipped creme fraiche, citrus zest",
          price: "$12",
        },
      ],
      gallery: [
        {
          id: "g1",
          url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
          alt: "Harbor Hearth dining room at dusk",
          rightsConfirmed: true,
        },
        {
          id: "g2",
          url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
          alt: "", // Intentional advisory issue for Quality Inspector demo
          rightsConfirmed: true,
        },
      ],
    },
    createdAt: isoNow,
    updatedAt: isoNow,
  };

  // Business 2: Aura Salon & Spa (Salon — second live sample site)
  const bizAura: Business = {
    id: "biz-aura",
    ownerId: owner1.id,
    name: "Aura Salon & Botanical Spa",
    description:
      "Calm neighborhood hair studio and skincare sanctuary in Dhanmondi offering precision cuts, herbal facials, and bridal styling.",
    confirmedCategory: "salon",
    language: "en",
    intake: {
      schemaVersion: "1.1",
      businessName: "Aura Salon & Botanical Spa",
      description:
        "Calm neighborhood hair studio and skincare sanctuary in Dhanmondi offering precision cuts, herbal facials, and bridal styling.",
      language: "en",
      stylePreference: "clean-minimal",
      phone: "+880 1711-550290",
      email: "bookings@aurasalon.bd",
      address: "House 18, Road 7, Dhanmondi, Dhaka",
      hours: "Sat–Thu, 10:30 AM – 8:30 PM",
      rightsConfirmed: true,
      services: [
        {
          id: "s1",
          name: "Signature Haircut & Blowdry",
          description: "Consultation, wash, precision cut",
          duration: "45 min",
          price: "BDT 1,200",
        },
        {
          id: "s2",
          name: "Botanical Hydrating Facial",
          description: "Gentle exfoliation & soothing botanical mask",
          duration: "60 min",
          price: "BDT 2,500",
        },
        {
          id: "s3",
          name: "Keratin Smoothing Treatment",
          description: "Frizz-control gloss therapy",
          duration: "120 min",
          price: "BDT 6,500",
        },
        {
          id: "s4",
          name: "Party & Event Makeup",
          description: "Long-wear soft glam finish",
          duration: "75 min",
          price: "BDT 4,000",
        },
      ],
    },
    createdAt: isoNow,
    updatedAt: isoNow,
  };

  // Business 3: Lumina Frames Studio (Draft with blocking issue)
  const bizLumina: Business = {
    id: "biz-lumina",
    ownerId: owner1.id,
    name: "Lumina Frames Photography",
    description:
      "Documentary wedding, holud, and portrait photography team capturing natural light stories across Dhaka and Chattogram.",
    confirmedCategory: "photography",
    language: "en",
    intake: {
      schemaVersion: "1.1",
      businessName: "Lumina Frames Photography",
      description:
        "Documentary wedding, holud, and portrait photography team capturing natural light stories across Dhaka and Chattogram.",
      language: "en",
      stylePreference: "gallery-first",
      phone: "+880 1819-440120",
      address: "Banani Road 11, Dhaka",
      hours: "By appointment, 10:00 AM – 7:00 PM",
      eventTypes: "Weddings, Holud, Family Portraits",
      rightsConfirmed: true,
      packages: [
        {
          id: "p1",
          name: "Single Event Coverage",
          description: "2 photographers, 5 hours, 250 edited photos",
          price: "BDT 28,000",
        },
        {
          id: "p2",
          name: "Full Wedding Story",
          description: "3 photographers, 2 events, printed photobook",
          price: "BDT 62,000",
        },
      ],
    },
    createdAt: isoNow,
    updatedAt: isoNow,
  };

  // Business 4: Tenant 2 — Dhaka Fresh Clean (Cleaning)
  const bizClean: Business = {
    id: "biz-clean",
    ownerId: owner2.id,
    name: "Dhaka Fresh Home Clean",
    description:
      "Reliable apartment deep-cleaning, sofa shampooing, and kitchen degreasing across Gulshan, Banani, and Uttara.",
    confirmedCategory: "cleaning",
    language: "en",
    intake: {
      schemaVersion: "1.1",
      businessName: "Dhaka Fresh Home Clean",
      description:
        "Reliable apartment deep-cleaning, sofa shampooing, and kitchen degreasing across Gulshan, Banani, and Uttara.",
      language: "en",
      stylePreference: "clean-minimal",
      phone: "+880 1911-330880",
      address: "Sector 7, Uttara, Dhaka",
      hours: "Daily, 8:00 AM – 8:00 PM",
      serviceAreas: "Gulshan, Banani, Uttara, Mirpur DOHS",
      rightsConfirmed: true,
      services: [
        {
          id: "c1",
          name: "Full Apartment Deep Clean",
          description: "Floor scrubbing, bathrooms, windows, and dusting",
          price: "BDT 4,500",
        },
        {
          id: "c2",
          name: "Sofa & Carpet Shampooing",
          description: "Hot-water extraction for up to 5 seats",
          price: "BDT 2,200",
        },
        {
          id: "c3",
          name: "Kitchen Degreasing & Hood Care",
          description: "Safe food-grade degreaser treatment",
          price: "BDT 1,800",
        },
      ],
    },
    createdAt: isoNow,
    updatedAt: isoNow,
  };

  const tplWarm = getTemplateById("tpl-rest-warm")!;
  const tplCalm = getTemplateById("tpl-salon-calm")!;
  const tplPhoto = getTemplateById("tpl-photo-lens")!;
  const tplClean = getTemplateById("tpl-clean-spark")!;

  // Harbor rev 3 (APPROVED + PUBLISHED)
  const harborRev3Config = buildFactGroundedConfig({
    category: "restaurant",
    intake: bizHarbor.intake,
    template: tplWarm,
  });
  const harborRev3Val = inspectWebsiteVersion({
    category: "restaurant",
    intake: bizHarbor.intake,
    config: harborRev3Config,
    template: tplWarm,
  });
  const verHarbor3: WebsiteVersion = {
    id: "ver-harbor-3",
    websiteId: "site-harbor",
    revision: 3,
    parentRevision: 2,
    status: "approved",
    schemaVersion: "1.1",
    templateVersion: tplWarm.version,
    config: harborRev3Config,
    validationResult: harborRev3Val,
    createdBy: owner1.id,
    createdAt: isoNow,
    approvedBy: owner1.id,
    approvedAt: isoNow,
  };

  // Harbor rev 4 (DRAFT with 1 seeded blocking phone mismatch matching Stitch UI!)
  const harborRev4Config = {
    ...harborRev3Config,
    contact: {
      ...harborRev3Config.contact,
      phone: "(207) 555-0199", // Intentional mismatch vs intake (207) 555-0148
    },
  };
  const harborRev4Val = inspectWebsiteVersion({
    category: "restaurant",
    intake: bizHarbor.intake,
    config: harborRev4Config,
    template: tplWarm,
  });
  const verHarbor4: WebsiteVersion = {
    id: "ver-harbor-4",
    websiteId: "site-harbor",
    revision: 4,
    parentRevision: 3,
    status: "draft",
    schemaVersion: "1.1",
    templateVersion: tplWarm.version,
    config: harborRev4Config,
    validationResult: harborRev4Val,
    createdBy: owner1.id,
    createdAt: isoNow,
    approvedBy: null,
    approvedAt: null,
  };

  // Aura rev 2 (APPROVED + PUBLISHED)
  const auraConfig = buildFactGroundedConfig({
    category: "salon",
    intake: bizAura.intake,
    template: tplCalm,
  });
  const auraVal = inspectWebsiteVersion({
    category: "salon",
    intake: bizAura.intake,
    config: auraConfig,
    template: tplCalm,
  });
  const verAura2: WebsiteVersion = {
    id: "ver-aura-2",
    websiteId: "site-aura",
    revision: 2,
    parentRevision: 1,
    status: "approved",
    schemaVersion: "1.1",
    templateVersion: tplCalm.version,
    config: auraConfig,
    validationResult: auraVal,
    createdBy: owner1.id,
    createdAt: isoNow,
    approvedBy: owner1.id,
    approvedAt: isoNow,
  };

  // Lumina rev 1 (DRAFT with missing phone in contact)
  const luminaBase = buildFactGroundedConfig({
    category: "photography",
    intake: bizLumina.intake,
    template: tplPhoto,
  });
  const luminaDraft = {
    ...luminaBase,
    contact: { ...luminaBase.contact, phone: "" },
  };
  const luminaVal = inspectWebsiteVersion({
    category: "photography",
    intake: bizLumina.intake,
    config: luminaDraft,
    template: tplPhoto,
  });
  const verLumina1: WebsiteVersion = {
    id: "ver-lumina-1",
    websiteId: "site-lumina",
    revision: 1,
    parentRevision: null,
    status: "draft",
    schemaVersion: "1.1",
    templateVersion: tplPhoto.version,
    config: luminaDraft,
    validationResult: luminaVal,
    createdBy: owner1.id,
    createdAt: isoNow,
    approvedBy: null,
    approvedAt: null,
  };

  // Dhaka Fresh Clean rev 1 (Tenant 2 APPROVED + PUBLISHED)
  const cleanConfig = buildFactGroundedConfig({
    category: "cleaning",
    intake: bizClean.intake,
    template: tplClean,
  });
  const cleanVal = inspectWebsiteVersion({
    category: "cleaning",
    intake: bizClean.intake,
    config: cleanConfig,
    template: tplClean,
  });
  const verClean1: WebsiteVersion = {
    id: "ver-clean-1",
    websiteId: "site-clean",
    revision: 1,
    parentRevision: null,
    status: "approved",
    schemaVersion: "1.1",
    templateVersion: tplClean.version,
    config: cleanConfig,
    validationResult: cleanVal,
    createdBy: owner2.id,
    createdAt: isoNow,
    approvedBy: owner2.id,
    approvedAt: isoNow,
  };

  const websites: Website[] = [
    {
      id: "site-harbor",
      businessId: bizHarbor.id,
      ownerId: owner1.id,
      slug: "harbor-hearth",
      templateId: tplWarm.id,
      locale: "en",
      publishedVersionId: verHarbor3.id,
      isPublished: true,
      currentStep: 5,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: "site-aura",
      businessId: bizAura.id,
      ownerId: owner1.id,
      slug: "aura-salon-dhaka",
      templateId: tplCalm.id,
      locale: "en",
      publishedVersionId: verAura2.id,
      isPublished: true,
      currentStep: 5,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: "site-lumina",
      businessId: bizLumina.id,
      ownerId: owner1.id,
      slug: "lumina-frames",
      templateId: tplPhoto.id,
      locale: "en",
      publishedVersionId: null,
      isPublished: false,
      currentStep: 4,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: "site-clean",
      businessId: bizClean.id,
      ownerId: owner2.id,
      slug: "dhaka-fresh-clean",
      templateId: tplClean.id,
      locale: "en",
      publishedVersionId: verClean1.id,
      isPublished: true,
      currentStep: 5,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const subscriptions: Subscription[] = [
    {
      id: "sub-elena-pro",
      businessId: bizHarbor.id,
      ownerId: owner1.id,
      plan: "professional",
      status: "active",
      periodStart: isoNow,
      periodEnd: nextMonth,
      providerReference: "test_seed_pro_elena",
      isTestMode: true,
    },
    {
      id: "sub-rafiq-basic",
      businessId: bizClean.id,
      ownerId: owner2.id,
      plan: "basic",
      status: "active",
      periodStart: isoNow,
      periodEnd: nextMonth,
      providerReference: "test_seed_basic_rafiq",
      isTestMode: true,
    },
  ];

  const enquiries: Enquiry[] = [
    {
      id: "enq-1",
      websiteId: "site-harbor",
      businessName: "Harbor Hearth Bistro",
      visitorName: "Maya Lin",
      contact: "maya.lin@example.com",
      message: "Private dining inquiry for 14 guests on Dec 19, gluten-free menu options.",
      status: "unread",
      createdAt: new Date(now.getTime() - 2 * 3600 * 1000).toISOString(),
    },
    {
      id: "enq-2",
      websiteId: "site-aura",
      businessName: "Aura Salon & Botanical Spa",
      visitorName: "Nadia Karim",
      contact: "+880 1712-908765",
      message: "Looking for bridal makeup trial availability for next Friday afternoon.",
      status: "unread",
      createdAt: new Date(now.getTime() - 22 * 3600 * 1000).toISOString(),
    },
    {
      id: "enq-3",
      websiteId: "site-harbor",
      businessName: "Harbor Hearth Bistro",
      visitorName: "Claire Dubois",
      contact: "claire.dubois@example.com",
      message: "Confirmed holiday catering deposit receipt—thank you!",
      status: "replied",
      createdAt: new Date(now.getTime() - 48 * 3600 * 1000).toISOString(),
    },
  ];

  const usageEvents: UsageEvent[] = Array.from({ length: 4 }, (_, i) => ({
    id: `use-seed-${i + 1}`,
    businessId: bizHarbor.id,
    kind: "generation",
    jobId: `job-seed-${i + 1}`,
    counted: true,
    periodKey,
    createdAt: isoNow,
  }));

  return {
    users: [owner1, owner2, admin],
    businesses: [bizHarbor, bizAura, bizLumina, bizClean],
    templates: INITIAL_TEMPLATES,
    websites,
    versions: [verHarbor3, verHarbor4, verAura2, verLumina1, verClean1],
    jobs: [],
    logs: [],
    subscriptions,
    payments: [
      {
        id: "pay-seed-1",
        subscriptionId: "sub-elena-pro",
        eventId: "evt_seed_elena_pro",
        amountMinor: 2900,
        currency: "USD",
        status: "succeeded",
        source: "test",
        createdAt: isoNow,
      },
    ],
    usageEvents,
    enquiries,
    rateLimits: {},
  };
}

let cachedState: DatabaseState | null = null;

export function readDb(): DatabaseState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      cachedState = JSON.parse(raw) as DatabaseState;
      return cachedState;
    }
  } catch {
    // Fall through to re-seed if file is corrupted
  }
  const seeded = createSeedState();
  writeDb(seeded);
  return seeded;
}

export function writeDb(state: DatabaseState): void {
  cachedState = state;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf8");
}

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const db = readDb();
  const now = Date.now();
  const entry = db.rateLimits[key];
  if (!entry || entry.resetAt < now) {
    db.rateLimits[key] = { count: 1, resetAt: now + windowMs };
    writeDb(db);
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  writeDb(db);
  return true;
}

export function getActiveSubscriptionForOwner(db: DatabaseState, ownerId: string): Subscription | null {
  const now = Date.now();
  const sub = db.subscriptions.find((s) => s.ownerId === ownerId && s.status === "active");
  if (!sub) return null;
  // Lazy expiry check (SRS Section 10.2)
  if (new Date(sub.periodEnd).getTime() < now) {
    sub.status = "expired";
    writeDb(db);
    return null;
  }
  return sub;
}

export function getCurrentPeriodKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
