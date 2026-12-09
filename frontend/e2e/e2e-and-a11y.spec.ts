import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { INITIAL_TEMPLATES } from "../src/lib/templates";

interface AxeViolationSummary {
  id: string;
  impact: string | null | undefined;
  description: string;
  nodesCount: number;
}

interface A11yScanRecord {
  target: string;
  url: string;
  viewport: string;
  passesCount: number;
  violationsCount: number;
  criticalOrSeriousCount: number;
  violations: AxeViolationSummary[];
}

const EVIDENCE_DIR = path.resolve(__dirname, "../../docs/evidence/e2e");
const scanResults: A11yScanRecord[] = [];
const flowResults: { name: string; status: "passed" | "failed"; notes: string }[] = [];

async function runAxeScan(
  page: import("@playwright/test").Page,
  target: string,
  url: string,
  viewport: string
): Promise<A11yScanRecord> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();

  const violations: AxeViolationSummary[] = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    description: v.description,
    nodesCount: v.nodes.length,
  }));

  const criticalOrSeriousCount = violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious"
  ).length;

  const record: A11yScanRecord = {
    target,
    url,
    viewport,
    passesCount: results.passes.length,
    violationsCount: violations.length,
    criticalOrSeriousCount,
    violations,
  };
  scanResults.push(record);
  return record;
}

test.describe("XenoSites AI — Core E2E Flows & 15-Template Accessibility Scan", () => {
  test("Core Flow 1: Public landing page + health APIs + axe scan", async ({ page, request }) => {
    const healthRes = await request.get("/api/v1/health");
    expect(healthRes.status()).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.status).toBe("ok");

    const readyRes = await request.get("/api/v1/ready");
    expect(readyRes.status()).toBe(200);
    const readyJson = await readyRes.json();
    expect(readyJson.status).toBe("ready");
    expect(readyJson.templatesLoaded).toBe(15);

    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("h1").first()).toBeVisible();
    const scan = await runAxeScan(page, "Landing Page", "/", "1280x800");

    flowResults.push({
      name: "Public Landing Page + Health APIs",
      status: "passed",
      notes: `/api/v1/health=ok, /api/v1/ready=ready (15 templates), axe violations=${scan.violationsCount} (critical/serious=${scan.criticalOrSeriousCount})`,
    });
  });

  test("Core Flow 2: Published sample sites (/s/harbor-hearth & /s/aura-salon-dhaka)", async ({
    page,
  }) => {
    for (const slug of ["harbor-hearth", "aura-salon-dhaka"]) {
      await page.goto(`/s/${slug}`, { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();
      const jsonLdCount = await page.locator('script[type="application/ld+json"]').count();
      expect(jsonLdCount).toBeGreaterThan(0);
      await runAxeScan(page, `Sample Site (${slug})`, `/s/${slug}`, "1280x800");
    }

    flowResults.push({
      name: "Published Sample Sites SSR + JSON-LD",
      status: "passed",
      notes: "Verified /s/harbor-hearth and /s/aura-salon-dhaka SSR rendering and LocalBusiness JSON-LD",
    });
  });

  test("Core Flow 3: Owner login, Dashboard, Wizard, and Admin 403 RBAC guard", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByLabel(/email/i).fill("elena@harborhearth.co");
    await page.getByLabel(/password/i).fill("password123");
    await page.getByRole("button", { name: /sign in|log in/i }).click();

    await page.waitForURL("**/dashboard", { timeout: 15_000 });
    await expect(page.locator("h1").first()).toBeVisible();
    await runAxeScan(page, "Owner Dashboard", "/dashboard", "1280x800");

    // Verify Wizard page loads for authenticated owner
    await page.goto("/wizard/new", { waitUntil: "networkidle" });
    await expect(page.locator("h1").first()).toBeVisible();
    await runAxeScan(page, "Business Intake Wizard", "/wizard/new", "1280x800");

    // Verify non-admin RBAC 403 guard on /admin
    await page.goto("/admin", { waitUntil: "networkidle" });
    await expect(page.getByText(/403 Forbidden/i)).toBeVisible();

    flowResults.push({
      name: "Owner Auth, Dashboard, Wizard & 403 Admin Guard",
      status: "passed",
      notes: "Owner signed in, accessed /dashboard & /wizard/new, and was blocked with 403 on /admin",
    });
  });

  test("Core Flow 4: Admin login & Platform Operations Console", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByLabel(/email/i).fill("admin@xenosites.ai");
    await page.getByLabel(/password/i).fill("admin123");
    await page.getByRole("button", { name: /sign in|log in/i }).click();

    await page.waitForURL("**/admin", { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: /Platform operations/i })).toBeVisible();
    await expect(page.getByText(/Templates \(15\)/i)).toBeVisible();
    await runAxeScan(page, "Admin Console", "/admin", "1280x800");

    flowResults.push({
      name: "Admin Auth & Platform Operations Console",
      status: "passed",
      notes: "Admin signed in, viewed 15 templates and platform metrics on /admin",
    });
  });

  test("Accessibility Scan: All 15 templates (Desktop 1280x800 & Mobile 375x812)", async ({
    page,
  }) => {
    expect(INITIAL_TEMPLATES.length).toBe(15);

    for (const tpl of INITIAL_TEMPLATES) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`/templates/${tpl.id}`, { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();
      await runAxeScan(page, `Template: ${tpl.name} (${tpl.id})`, `/templates/${tpl.id}`, "1280x800");

      await page.setViewportSize({ width: 375, height: 812 });
      const overflowPx = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflowPx).toBeLessThanOrEqual(2);
    }

    flowResults.push({
      name: "All 15 Templates Desktop + 375px Mobile Scan",
      status: "passed",
      notes: "Scanned all 15 templates with axe-core (wcag2a, wcag2aa) and verified <=2px horizontal overflow at 375px",
    });
  });

  test.afterAll(() => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

    const totalScans = scanResults.length;
    const totalViolations = scanResults.reduce((acc, r) => acc + r.violationsCount, 0);
    const totalCriticalOrSerious = scanResults.reduce(
      (acc, r) => acc + r.criticalOrSeriousCount,
      0
    );

    const payload = {
      generatedAt: new Date().toISOString(),
      standard: "WCAG 2.0/2.1 Level A & AA (axe-core)",
      templatesScanned: INITIAL_TEMPLATES.length,
      totalPagesScanned: totalScans,
      totalViolations,
      totalCriticalOrSerious,
      flows: flowResults,
      scans: scanResults,
    };

    fs.writeFileSync(
      path.join(EVIDENCE_DIR, "e2e_a11y_report.json"),
      JSON.stringify(payload, null, 2),
      "utf-8"
    );

    const lines: string[] = [
      "# XenoSites AI — Playwright E2E & Accessibility (`axe-core`) Evidence",
      "",
      `- **Generated At:** ${payload.generatedAt}`,
      `- **Accessibility Standard:** ${payload.standard}`,
      `- **Templates Scanned:** ${payload.templatesScanned}/15 (Desktop 1280×800 + Mobile 375×812 overflow check)`,
      `- **Total Pages Scanned:** ${totalScans}`,
      `- **Total Violations:** ${totalViolations} (**Critical/Serious:** ${totalCriticalOrSerious})`,
      "",
      "## Core E2E Flows",
      "| Flow | Status | Notes |",
      "| --- | --- | --- |",
      ...flowResults.map((f) => `| ${f.name} | ${f.status.toUpperCase()} | ${f.notes} |`),
      "",
      "## Accessibility Scan Summary (WCAG 2.0/2.1 A & AA)",
      "| Target | URL | Viewport | Passes | Violations | Critical/Serious |",
      "| --- | --- | --- | ---: | ---: | ---: |",
      ...scanResults.map(
        (r) =>
          `| ${r.target} | \`${r.url}\` | ${r.viewport} | ${r.passesCount} | ${r.violationsCount} | ${r.criticalOrSeriousCount} |`
      ),
      "",
    ];

    const withViolations = scanResults.filter((r) => r.violations.length > 0);
    if (withViolations.length > 0) {
      lines.push("## Violation Details");
      for (const rec of withViolations) {
        lines.push(`### ${rec.target} (\`${rec.url}\`)`);
        for (const v of rec.violations) {
          lines.push(`- **${v.id}** (${v.impact ?? "unknown"}, ${v.nodesCount} node(s)): ${v.description}`);
        }
        lines.push("");
      }
    }

    fs.writeFileSync(path.join(EVIDENCE_DIR, "e2e_a11y_summary.md"), lines.join("\n"), "utf-8");
  });
});
