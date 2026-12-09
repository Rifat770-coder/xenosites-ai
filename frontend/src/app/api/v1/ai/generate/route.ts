import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { generateWebsiteConfig } from "@/lib/ai/generator";
import { inspectWebsiteVersion } from "@/lib/ai/inspector";
import { resolveActiveProvider } from "@/lib/ai/provider";
import {
  checkRateLimit,
  getActiveSubscriptionForOwner,
  getCurrentPeriodKey,
  newId,
  readDb,
  writeDb,
} from "@/lib/store";
import { GenerationJob, PLAN_CATALOG, WebsiteVersion } from "@/lib/types";

export async function POST(req: NextRequest) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");

  if (!checkRateLimit(`ai:generate:${session.sub}`, 20, 60_000)) {
    return apiError(429, "RATE_LIMITED", "Generation rate limit exceeded. Try again shortly.");
  }

  try {
    const idempotencyKey =
      req.headers.get("idempotency-key") ||
      req.headers.get("Idempotency-Key") ||
      newId("idem");

    const body = (await req.json()) as {
      websiteId?: string;
      templateId?: string;
    };

    const db = readDb();

    // Idempotency check
    const existingJob = db.jobs.find((j) => j.idempotencyKey === idempotencyKey);
    if (existingJob) {
      return NextResponse.json({ job: existingJob }, { status: 202 });
    }

    const website = db.websites.find(
      (w) => w.id === body.websiteId && w.ownerId === session.sub
    );
    if (!website) {
      return apiError(404, "NOT_FOUND", "Website not found.");
    }

    if (body.templateId) {
      const tpl = db.templates.find((t) => t.id === body.templateId && t.isActive);
      if (!tpl) return apiError(422, "INVALID_TEMPLATE", "Selected template is inactive.");
      website.templateId = tpl.id;
    }

    const business = db.businesses.find((b) => b.id === website.businessId)!;
    const template = db.templates.find((t) => t.id === website.templateId)!;

    // Enforce monthly generation quota per business (SRS 6.3)
    const activeSub = getActiveSubscriptionForOwner(db, session.sub);
    const maxGenerations = activeSub
      ? PLAN_CATALOG[activeSub.plan].maxGenerationsPerMonth
      : 5; // Free trial preview quota
    const periodKey = getCurrentPeriodKey();
    const usedThisMonth = db.usageEvents.filter(
      (u) => u.businessId === business.id && u.counted && u.periodKey === periodKey
    ).length;

    if (usedThisMonth >= maxGenerations) {
      return apiError(
        429,
        "QUOTA_EXCEEDED",
        `Monthly generation limit (${maxGenerations}) reached for this business.`
      );
    }

    const now = new Date().toISOString();
    const activeProvider = resolveActiveProvider().config;
    const job: GenerationJob = {
      id: newId("job"),
      websiteId: website.id,
      idempotencyKey,
      status: "running",
      resultVersionId: null,
      attempts: 1,
      mode: activeProvider ? activeProvider.provider : "fact-grounded-local",
      startedAt: now,
      finishedAt: null,
    };

    db.jobs.push(job);
    writeDb(db);

    const start = Date.now();
    const category = business.confirmedCategory ?? "restaurant";
    const { config, mode, model } = await generateWebsiteConfig({
      category,
      intake: business.intake,
      template,
    });

    const validationResult = inspectWebsiteVersion({
      category,
      intake: business.intake,
      config,
      template,
    });

    const latestRev = db.versions
      .filter((v) => v.websiteId === website.id)
      .reduce((max, v) => Math.max(max, v.revision), 0);

    const version: WebsiteVersion = {
      id: newId("ver"),
      websiteId: website.id,
      revision: latestRev + 1,
      parentRevision: latestRev > 0 ? latestRev : null,
      status: validationResult.passed ? "validated" : "draft",
      schemaVersion: "1.1",
      templateVersion: template.version,
      config,
      validationResult,
      createdBy: session.sub,
      createdAt: new Date().toISOString(),
      approvedBy: null,
      approvedAt: null,
    };

    db.versions.push(version);
    job.status = "succeeded";
    job.mode = mode;
    job.resultVersionId = version.id;
    job.finishedAt = new Date().toISOString();
    website.currentStep = 4;
    website.updatedAt = new Date().toISOString();

    // Count succeeded generation against quota
    db.usageEvents.push({
      id: newId("use"),
      businessId: business.id,
      kind: "generation",
      jobId: job.id,
      counted: true,
      periodKey,
      createdAt: new Date().toISOString(),
    });

    db.logs.push({
      id: newId("log"),
      jobId: job.id,
      websiteId: website.id,
      kind: "generate",
      model,
      promptVersion: "v1.1",
      schemaVersion: "1.1",
      latencyMs: Date.now() - start,
      validationSummary: `blocking=${validationResult.blockingCount} advisory=${validationResult.advisoryCount}`,
      createdAt: new Date().toISOString(),
    });

    writeDb(db);

    return NextResponse.json({ job, version }, { status: 202 });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid generation request.");
  }
}
