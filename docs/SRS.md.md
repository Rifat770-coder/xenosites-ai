# XenoSites AI: Coding Agent Implementation Prompt Pack

Source of truth: `docs/SRS.md` (XenoSites AI Project Blueprint and SRS v1.1).

## ব্যবহারের নিয়ম (Bengali)

1. SRS ফাইলটা repo-তে `docs/SRS.md` নামে রাখুন।
2. প্রথমে **Prompt 0 (Master)** দিন। এজেন্ট প্ল্যান ও টাস্ক ফাইল বানিয়ে আপনার "go"-এর অপেক্ষা করবে।
3. এরপর M0+M1 থেকে M8 পর্যন্ত **একটা একটা করে** প্রম্পট দিন। আগেরটা verify না হলে পরেরটা দেবেন না।
4. প্রতিটা প্রম্পটের শেষে `TASK TRACKING` ব্লক আছে। এজেন্ট কাজ শেষ করলে `INCOMPLETE_TASKS.md`-এ checkbox টিক হবে এবং `COMPLETE_TASKS.md`-এ এন্ট্রি যোগ হবে।
5. আপনার নিজের কাজ (Human Tasks, `H-xx`) এজেন্ট টিক দেবে না। সেগুলো আপনি করে দিলে তারপর এজেন্টকে বলবেন।

---

## Task Tracking System (সব প্রম্পটে প্রযোজ্য)

এজেন্ট এই দুটো ফাইল maintain করবে:

| ফাইল | কাজ |
| --- | --- |
| `docs/tasks/INCOMPLETE_TASKS.md` | সব টাস্কের master list। শুরুতে সব `- [ ]`। কাজ verified হলে `- [x]` হবে |
| `docs/tasks/COMPLETE_TASKS.md` | শুধু শেষ হওয়া টাস্ক: তারিখ, commit SHA, test/evidence path সহ |

টাস্ক ফরম্যাট:

```
- [ ] T-M3-04 | P0 | FR-06 | POST /ai/classify with abstention | evidence: docs/evidence/classification/
```

ID স্কিম: `T-<milestone>-<nn>` এজেন্টের কাজের জন্য, `H-<nn>` মানুষের কাজের জন্য (Human), `B-<nn>` blocker-এর জন্য।

---

## Prompt 0: Master Prompt (সবার আগে, একবার)

```
You are the lead engineer for XenoSites AI. The full specification is in docs/SRS.md
(XenoSites AI Project Blueprint and SRS v1.1). Read ALL of it before writing code.

NON-NEGOTIABLE RULES
1. The SRS is the source of truth. Rubric criteria (Section 3) outrank everything else.
   P0 = build and prove it works. P1 = only after P0 is complete and evidenced.
   P2 = never build.
2. Build FULLY WORKING vertical slices: DB migration -> backend API -> typed client ->
   UI -> tests, all connected. No placeholder screens, no TODO stubs, no hardcoded fake
   data, no mock AI or billing outside tests. If a feature cannot work end to end, say so
   explicitly instead of faking it.
3. Never fabricate metrics, URLs, screenshots, user feedback, payments, datasets or Git
   history. Evaluation numbers come only from scripts that actually ran.
4. Never commit secrets. Use .env.example with placeholders. If a credential is missing
   (Supabase, LLM key, hosting), STOP that integration, record the blocker in
   docs/decisions.md and as a B-xx entry in INCOMPLETE_TASKS.md, tell me exactly what I
   must provide, and continue independent work.
5. Backend is the single authorization authority. Cross-tenant access returns 404.
   The model produces data, never code. Allowlisted UI components only.
6. After every slice: run lint, type-check and tests, read the real output, and fix
   failures before moving on. Show me the command output as evidence.
7. Conventional commits, one per vertical slice (feat(auth), feat(ai): ..., test(tenant)).
   Keep CI green. Never backdate or squash history to hide work.
8. Update docs/rubric-map.md and save evidence under docs/evidence/ at each milestone.

TASK TRACKING (mandatory for the whole project)
Create and maintain two files:
  docs/tasks/INCOMPLETE_TASKS.md  - master checklist of EVERY task, grouped by milestone
                                    M0..M8. Format per line:
      - [ ] T-M3-04 | P0 | FR-06 | short description | evidence: <path>
  docs/tasks/COMPLETE_TASKS.md    - log of finished tasks only.
Rules:
  a. At the start of every session, read both files and continue from the first
     unchecked P0 task. Never rely on memory of earlier sessions.
  b. A task may be marked done ONLY after you ran its verification (test, command or
     script) and read the real output. Then do BOTH:
       1. In INCOMPLETE_TASKS.md change "- [ ]" to "- [x]" for that exact line.
       2. Append to COMPLETE_TASKS.md:
          - [x] T-M3-04 | date (UTC) | commit <short SHA> | verified by: <test or command> | evidence: <path>
  c. Never tick a task that is partial, mocked, untested or failing. If partly done, keep
     it "- [ ]" and add a sub-line "  - progress: <what remains>".
  d. Tasks that need me (credentials, dataset writing, human labeling, ratings, usability
     study) are tagged H-xx. You must NEVER tick or fabricate them. Prepare templates
     and tooling, leave the H-xx unchecked, and list them in your end-of-session report.
  e. Blocked tasks stay unchecked and get a B-xx line with the exact blocker.
  f. Never delete tasks. New work discovered later is added with the next T- id.
  g. Keep both files consistent: every "- [x]" in INCOMPLETE_TASKS.md must have a matching
     entry in COMPLETE_TASKS.md, and vice versa. Run a consistency check before every commit.
  h. Commit the task files together with the code they relate to.
  i. End every session with a report: tasks completed (IDs), tasks still open, blockers,
     human tasks pending, and the current P0 completion percentage.

FIRST TASK (do not write feature code yet)
A. Inspect the repo and existing files; preserve unrelated work.
B. Create docs/plan.md: a table mapping every requirement ID (FR-xx, NFR-xx, AI-xx, API
   routes) and every rubric criterion to planned files, tests and evidence paths, with
   P0/P1/P2 marked.
C. Create docs/decisions.md with these decisions, each with a short reason:
   - ai_generation_logs uses nullable job_id and website_id plus a CHECK that at least
     one is set.
   - Rate limiting is Postgres-backed, not in-process.
   - FR-15: role guard and error counts are P0; admin views are P1.
D. Create the two task files and pre-populate INCOMPLETE_TASKS.md with a COMPLETE list of
   tasks for M0-M8 derived from the SRS (P0 first, then P1; never P2), including the H-xx
   human tasks:
     H-01 Supabase project + keys        H-02 LLM provider key
     H-03 Vercel + Render accounts       H-04 write/collect >=100 non-synthetic test rows
     H-05 hand-label >=30 recommendation briefs (2-3 labelers)
     H-06 rate >=20 blind generation outputs (2 reviewers)
     H-07 run usability study (>=5 participants x 3 briefs)
   COMPLETE_TASKS.md starts empty with a header.
E. Report the plan summary, task counts per milestone, every credential or manual input I
   must supply, then wait for my "go" before M0.
Answer in English for code and docs; explain to me in Bengali where useful.
```

---

## Prompt 1: M0 + M1 (Freeze ও Deploy skeleton)

```
Implement milestones M0 and M1 from docs/SRS.md Section 13, fully working.
Start by reading docs/tasks/INCOMPLETE_TASKS.md and working through the M0 and M1 tasks.

M0: monorepo structure from Section 12 (frontend/, backend/, ai/, docs/, tests/,
.github/workflows/ci.yml, docker-compose.yml, .env.example, README.md, LICENSE).
Initialize docs/rubric-map.md and decisions.md. CI must run lint, type-check and tests
for both frontend and backend and be green.

M1 (backend):
- FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, pinned dependencies.
- Create ALL tables from Section 6.1 via Alembic migrations, with UTC timestamps, explicit
  ON DELETE rules, the deferrable published_version_id FK, UNIQUE constraints (slug,
  (website_id, revision), idempotency_key, event_id, storage_key) and indexes on owner_id,
  business_id, website_id, slug, (website_id, revision). Add the check/trigger ensuring
  published_version_id references an APPROVED version of the SAME website.
- Auth: verify Supabase JWT (issuer, audience, expiry, signature via JWKS). Role is
  assigned by the server only; the client can never set it. Dependencies: current_user,
  require_admin, and a tenant guard resolving website -> business -> owner, returning 404
  for non-owned objects.
- Error model from Section 7.1: stable error_code, safe message, field_errors, request_id.
  Request-ID middleware, structured JSON logs, /health and /ready (DB check).
- CRUD: POST/PATCH /businesses, POST /websites (enforce plan site limit), GET
  /websites/{id}. OpenAPI available at /docs.
- Postgres-backed rate limiter (works across multiple workers) for auth, AI, uploads and
  public forms.
- Deny-all RLS on app tables as defense in depth.

M1 (frontend): Next.js App Router + TypeScript + Tailwind + shadcn/ui, typed API client
generated from OpenAPI, signup/login/logout via Supabase, protected dashboard, landing
page shell (FR-01), loading/empty/error states.

TESTS (must pass, show output): JWT invalid/expired/wrong audience rejected; client cannot
set role; Owner A cannot read or edit Owner B's business or website (404); non-admin gets
403 on admin routes; /health and /ready work.

DEPLOY: write the deployment guide and, with the credentials I provide, deploy the
skeleton (Vercel + Render or equivalent) with a live /health. Measure and record RAM, cold
start, build limits and LLM quota in docs/decisions.md. If I have not given credentials
yet, prepare everything, add B-xx blockers, and tell me exactly what to do. Do not claim
any deployment that does not exist.

TASK TRACKING: follow the tracking rules from Prompt 0. For each finished M0/M1 task,
tick it in INCOMPLETE_TASKS.md and log it in COMPLETE_TASKS.md with SHA and the test that
verified it. Update docs/rubric-map.md. End with the session report.
```

---

## Prompt 2: M2 (Core UI, Intake, Template Renderer)

```
Implement M2 from docs/SRS.md, fully working. Read both task files first and continue
from the first unchecked M2 task.

BACKEND
- Category intake schemas (Section 4.3) as versioned Pydantic models for all 5 categories,
  with per-category required-to-publish rules and field-level errors (FR-03). Store in
  businesses.intake_json with intake_schema_version. Progress saved after every wizard step.
- POST /media (FR-04, NFR-01): 5 MB limit, JPG/PNG/WebP only, magic-byte validation,
  re-encode with Pillow, strip EXIF, reject SVG/executables, rights_confirmed checkbox,
  alt text, private bucket with signed URLs, copy to public bucket only when part of a
  published snapshot.

FRONTEND
- Wizard with 5 steps (Business, Analysis, Template, Customize, Publish), progress
  persisted, resume after reload.
- Category-specific intake forms with validation, language, style, contact, asset upload.
- Config-driven section renderer with ALLOWLISTED section components only (hero, about,
  menu/services, packages, gallery, testimonials, contact, enquiry form, footer, etc.).
  Output escaped; links restricted to http, https, tel, mailto (block javascript: and
  data:).
- First template per category working end to end, desktop + 375px mobile preview.
- Accessibility: labelled controls, visible focus, keyboard navigation, 4.5:1 contrast.

TESTS: intake validation per category, malicious/mismatched upload rejection, scheme
allowlist, renderer snapshot test, section config validation.

DATASET WORKSTREAM: create ai/datasets/ with the manifest schema from AI-01 (source,
license, label rule, language, synthetic flag, annotator), a labeling guideline document,
and an annotation CSV template. Generate only clearly flagged synthetic rows for TRAINING.
Do NOT invent real or consented data. Leave empty template files for the non-synthetic
test set that I and my classmates fill (task H-04 stays unchecked).

TASK TRACKING: tick finished tasks in INCOMPLETE_TASKS.md, log them in
COMPLETE_TASKS.md, save screenshots (375px and desktop) under docs/evidence/, update
rubric-map, and end with the session report.
```

---

## Prompt 3: M3 (Classifier, AI-01)

```
Implement M3 (AI-01) from docs/SRS.md Sections 8 and 9.2 exactly. Read both task files
first.

1. Dataset tooling: manifest validation, near-duplicate removal, grouping variants from
   the same seed prompt BEFORE splitting, stratified 70/10/20 split with a recorded seed,
   and an automatic assertion that the TEST set contains zero synthetic rows. Classes:
   restaurant, salon, education/tutoring, cleaning, photography, other. Include hard cases
   (mixed businesses, very short briefs, negations, vague text, out-of-scope -> other) and
   a Bangla/Banglish slice (P1).
2. If my real/hand-written test data is not present yet, build everything and STOP the
   final evaluation step. Tell me how many rows are missing. Do not generate test rows
   yourself. H-04 stays unchecked.
3. ai/train.py: TF-IDF (word + char n-grams, fit on train only) + Logistic Regression,
   tuned on validation only, then frozen. Calibration if justified. Save the model
   artifact with a version.
4. Baselines: majority class, keyword rules, zero-shot LLM classifier (via the provider
   adapter).
5. ai/evaluation/: accuracy, macro P/R/F1, per-class report, confusion matrix, Expected
   Calibration Error, accuracy-vs-coverage curve, per-language results, hard-case and
   out-of-scope slices. `make eval` regenerates all tables/figures; raw scored outputs and
   seeds committed. Evaluate on test exactly once for the report. If results miss targets
   or look near 1.00, report and stress-test them. Do not retune on test.
6. Choose and document the abstention threshold from the validation curve.
7. POST /ai/classify (category, confidence, alternatives, abstain flag, model_version).
   Low confidence or "other" forces manual selection; the override is logged. If the
   artifact fails to load, return a clear error and let the UI fall back to manual
   selection.
8. Analysis step in the wizard: show confidence, alternatives, abstention state, owner
   confirmation.

Tests: classify endpoint, abstain path, model-load failure path, split leakage check.
Evidence under docs/evidence/classification/.

TASK TRACKING: tick and log finished tasks. A metric task is complete only when the metrics
JSON exists from a real run. End with the session report.
```

---

## Prompt 4: M4 (Templates ও Recommender, AI-02)

```
Implement M4 (AI-02) from docs/SRS.md, fully working. Read both task files first.

1. Build 15 template variants (3 per category) from the shared allowlisted section
   components, with real differences in layout, palette and feature set. Each has
   metadata: category, variant, style_tags, supported_sections, features, languages,
   summary, version. A seed script inserts them into the templates table.
2. Embedding adapter with two backends: hosted embedding API (default) and local ONNX,
   plus a TF-IDF cosine fallback. Precompute template embeddings at seed time; log the
   embedding_backend used with every result.
3. Recommender: filter by category compatibility and required features, then rank by
   cosine similarity plus explicit style-tag match with documented weights. Return top 3
   with similarity score (labeled "similarity", never "probability"), matched attributes
   and a human-readable reason. Never recommend a template lacking required features.
4. POST /ai/recommend and the Template step UI (3 cards with live thumbnail preview,
   selection saved).
5. Evaluation harness: baselines random-eligible, category-only, style-tag-only. Metrics
   Top-1, Top-3, MRR, NDCG@3, labeler agreement. Provide a labeling sheet template for
   >=30 held-out briefs ranked by 2-3 labelers. I will do the labeling (H-05 stays
   unchecked); do NOT invent labels. Report within-category and cross-category slices.

Tests: ineligible templates never returned, deterministic ranking, backend fallback.
Evidence under docs/evidence/recommendation/.

TASK TRACKING: tick and log finished tasks, then end with the session report.
```

---

## Prompt 5: M5 (Generation ও Inspector, AI-03 + AI-04)

```
Implement M5 (AI-03 and AI-04) from docs/SRS.md, fully working with REAL LLM integration.
Read both task files first.

GENERATION
- Provider adapter (Gemini default, OpenAI optional), JSON/structured output, low
  temperature, size limits, exponential backoff, hash-keyed cache for evaluation reruns
  only.
- Versioned prompts in ai/prompts/. Business text and uploads are wrapped as untrusted DATA
  and never treated as instructions (prompt-injection resistant).
- Pydantic typed section variants, unknown keys rejected, allowlisted CTA targets and
  link schemes, references only to verified fields and approved assets.
- Fact policy enforced in code: prices, hours, addresses, phone, awards, reviews are never
  invented, and owner-supplied numbers/contacts are preserved exactly.
- POST /ai/generate (Idempotency-Key header, 202), persisted generation_jobs, background
  worker, GET /ai/jobs/{id} polling; stale running jobs marked failed on startup. Bounded
  repair loop (max 2). On failure keep the previous draft and record failed_validation or
  failed_upstream. No fake output. A DEMO mode, if any, is labeled DEMO and off by
  default.
- Quota per business (Section 6.3): count only succeeded and failed_validation jobs,
  repair attempts count once; write usage_events; enforce server-side.
- ai_generation_logs: sanitized logs with model, prompt_version, schema_version, latency,
  tokens, validation summary.

INSPECTOR
- Deterministic blocking checks: required fields per category, facts match intake (name,
  phone, address, hours, prices), URL/phone format, allowed sections, template
  compatibility, asset references and alt text, locale consistency, safe content, schema
  version.
- LLM reviewer: advisory unless it cites a deterministic fact mismatch.
- Issue format: code, path, severity, message, suggested_fix. Blocking issues stop
  approval.
- POST /ai/validate.

FRONTEND: generation progress UI that survives page reload, retry on failure, honest error
messages, issues panel with jump-to-field.

EVALUATION HARNESS (do not run the human parts): 30+ brief set builder (sparse, long,
noisy, prompt-injection), automatic metrics (schema validity before/after repair, repair
count, fact-preservation rate, latency median/p95, estimated cost), template-only
baseline, human rating sheet for >=20 blind outputs (H-06 stays unchecked), seeded-defect
generator independent of the check code (missing field, wrong phone, invented price,
incompatible section, missing alt text), per-issue precision/recall/false-block rate with
the LLM reviewer scored separately.

Tests: provider failure, invalid JSON repair, injection input, idempotent job, quota logic,
fact-preservation, each deterministic check. Evidence under docs/evidence/generation/.

TASK TRACKING: tick and log finished tasks. If the LLM key is missing, add a B-xx blocker,
leave the dependent tasks unchecked, and continue with independent ones.
End with the session report.
```

---

## Prompt 6: M6 (Editor, Publishing, Billing)

```
Implement M6 from docs/SRS.md Sections 6.2, 7 and 10, fully working. Read both task files
first.

EDITOR
- Desktop/mobile preview. Edit text, colors, images and supported sections. Every save =
  PATCH /websites/{id} with expected_revision, creating a NEW validated draft revision
  (previous revisions immutable except status). 409 on conflict, with a clear UI message.
- Version list; approve an exact validated revision (POST /approve). Blocking issues
  prevent approval.

BILLING (TEST MODE ONLY)
- Plan catalog and limits from Section 6.3. POST /subscriptions/checkout creates a pending
  subscription; POST /subscriptions/test-complete (authorized) moves pending -> active or
  failed on the server. The client never sends a success flag. Unique event_id prevents
  duplicate payments/entitlements. Every payment screen carries a TEST MODE label. No card
  data is collected. Lazy expiry on public read and owner actions. Seeded demo accounts
  with a pre-activated, labeled test subscription.

PUBLISH
- POST /publish: one transaction verifying ownership, exact approved revision, no blocking
  issues, active entitlement, plan site limit and slug uniqueness; sets
  published_version_id and is_published; triggers secret-protected Next.js revalidation.
  POST /unpublish keeps history. Public /s/[slug] server-renders the published snapshot
  only, 404 otherwise. Media copied to the public bucket only for published snapshots.
- Public enquiry form (POST /public/sites/{slug}/enquiries): validation, honeypot,
  DB-backed rate limit, 201. Owner dashboard lists enquiries (owner read only).
- Minimal admin role guard and aggregate error counts endpoint.

Tests: atomic publish, republish while editing a newer draft, unpublish -> 404, revision
conflict, duplicate payment event, expired plan, drafts invisible to public, quota,
cross-tenant denial.

Only if M6 is stable and all its P0 tasks are ticked: P1 rollback and unlisted preview
links (add them as separate P1 tasks).

TASK TRACKING: tick and log finished tasks, then end with the session report.
```

---

## Prompt 7: M7 (Evaluation, Security, E2E)

```
Implement M7 from docs/SRS.md Sections 9 and 11.2. Read both task files first.

1. Playwright E2E: two owners each create a distinct site (classify -> recommend ->
   generate -> inspector catches a seeded issue -> edit -> test checkout -> publish ->
   visitor enquiry -> republish -> unpublish). Cross-tenant denial. Run at 375px and
   desktop.
2. Accessibility scan (axe) on all 15 templates and a broken-link checker; save reports.
3. Security test suite: Owner A cannot access Owner B, non-admin denied admin API, public
   cannot read drafts, malicious uploads rejected, injected script and bad URL scheme
   neutralized, prompt-injection inputs do not change behavior, rate limits hold across
   workers.
4. Run `make eval` for the evaluations whose human inputs I have already supplied. For any
   missing human input (test labels, ratings, usability data), list exactly what is
   missing and do NOT fabricate it. H-04..H-07 stay unchecked until I confirm.
5. Generate the usability-study toolkit: task protocol, counterbalanced assignment, timing
   sheet, satisfaction questionnaire, and an analysis script (median, p95, effect size,
   limitations). Leave data cells empty.
6. Write a limitations file listing every failure case and every miss against targets.

Everything is saved under docs/evidence/, and every number must be traceable to a file.

TASK TRACKING: tick and log finished tasks. Include in the session report a table of
every unchecked H-xx task with exactly what I must provide.
```

---

## Prompt 8: M8 (Finalize)

```
Implement M8 from docs/SRS.md Sections 12, 14 and 15. Read both task files first.

- README: prerequisites, pinned versions, install, migrations, template seed with
  embeddings, training, evaluation, run backend/frontend, tests, demo accounts,
  screenshots.
- docs/proposal (1-2 pages) and docs/report (3-5 pages) built ONLY from real evidence
  files, with an architecture figure, ERD, evaluation tables vs baselines, error cases,
  usability results (only if real data exists), limitations. Mark any section lacking
  evidence as PENDING instead of filling it in.
- Export OpenAPI docs, finalize docs/rubric-map.md, capture screenshots for the wizard,
  analysis, editor, inspector, checkout (TEST MODE), published site on mobile, admin, and
  two tenants.
- Run the full acceptance matrix (Section 15.1 gates G1-G8) and report pass/fail per gate
  with evidence paths.
- Confirm: no secrets in the repo, no real charges, no unresolved critical security
  issues.
- Fill the handover manifest (Section 15.3); every item stays "pending" until produced and
  verified. Tag v1.0.0-capstone and record the SHA. Write a rehearsable demo script per
  Section 15.2.

TASK TRACKING: final audit of both task files. Report: total tasks, ticked, unticked by
priority, every open H-xx and B-xx, and confirm both files are consistent. Do not tick
anything that lacks evidence.
```

---

## Recovery Prompt (এজেন্ট থেমে গেলে বা নতুন সেশন শুরু করলে)

```
Read docs/SRS.md, docs/plan.md, docs/decisions.md, docs/tasks/INCOMPLETE_TASKS.md and
docs/tasks/COMPLETE_TASKS.md. Run the task-file consistency check and fix any mismatch
(never by ticking unverified work). Then re-run the tests for the last 3 completed tasks
to confirm they still pass; if any fail, untick it, remove its COMPLETE_TASKS.md entry and
fix it. Continue from the first unchecked P0 task using the rules in Prompt 0. End with the
session report.
```

---

## আপনার নিজের কাজ (Human Tasks)

| ID | কাজ |
| --- | --- |
| H-01 | Supabase প্রজেক্ট বানিয়ে keys দেওয়া |
| H-02 | LLM provider (Gemini/OpenAI) key দেওয়া |
| H-03 | Vercel ও Render অ্যাকাউন্ট ও deploy অনুমতি |
| H-04 | ১০০+ non-synthetic test row লেখা বা সংগ্রহ করা |
| H-05 | ৩০+ brief-এর recommendation labeling (২-৩ জন) |
| H-06 | ২০+ blind output-এর human rating (২ জন reviewer) |
| H-07 | Usability study (৫+ জন, প্রত্যেকে ৩টা brief) |

এজেন্ট এগুলো fabricate করবে না। কাজ শেষ করে আপনি তাকে জানালে তবেই টিক পড়বে।
