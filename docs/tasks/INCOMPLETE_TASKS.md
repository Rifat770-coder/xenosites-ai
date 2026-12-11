# XenoSites AI — Master Task Checklist (M0–M8)

Legend: `T-M<n>-<nn>` = Agent task | `H-<nn>` = Human task (NEVER ticked by agent) | `B-<nn>` = Active blocker.

## Active Blockers
- [x] B-01 | RESOLVED | Python 3.12.10 installed via winget; `backend/.venv` created and `ruff` + `pytest` (6/6) + `eval_inspector.py` executed cleanly.
- [x] B-02 | RESOLVED | Supabase project (`xenosites-ai`, `ap-south-1`) connected via Session Pooler; `alembic upgrade head` created all 14 app tables + approved-version trigger + deny-all RLS.
- [x] B-03 | RESOLVED | Custom OpenAI-compatible LLM provider configured and connection-tested via Dashboard AI provider settings (`H-02`).
- [ ] B-04 | BLOCKER | Missing Vercel & Render deployment access/tokens — depends on H-03.

## Human Tasks (Must be completed by user)
- [x] H-01 | HUMAN | Create Supabase project and supply `DATABASE_URL`, JWKS URL, anon/service keys, and private/public storage buckets
- [x] H-02 | HUMAN | Supply LLM provider API key (`GEMINI_API_KEY` or `OPENAI_API_KEY` or Custom OpenAI-compatible API)
- [ ] H-03 | HUMAN | Provide Vercel + Render accounts and deployment authorization
- [ ] H-04 | HUMAN | Write/collect >=100 non-synthetic classification test rows in `ai/datasets/test_non_synthetic_template.csv`
- [ ] H-05 | HUMAN | Hand-label >=30 recommendation briefs (2–3 labelers) in `ai/datasets/recommendation_labeling_template.csv`
- [ ] H-06 | HUMAN | Blind-rate >=20 generation outputs (2 reviewers) using `ai/evaluation/human_rating_sheet.csv`
- [ ] H-07 | HUMAN | Run end-to-end usability study (>=5 participants x 3 briefs) using `docs/evidence/usability/study_protocol.md`

## M0: Freeze & Monorepo Setup
- [x] T-M0-01 | P0 | M0 | Create `docs/plan.md`, `docs/decisions.md`, `docs/rubric-map.md`, and task tracking files | evidence: docs/plan.md
- [x] T-M0-02 | P0 | M0 | Initialize monorepo structure (`frontend/`, `backend/`, `ai/`, `docs/`, `.github/workflows/ci.yml`, `docker-compose.yml`, `.env.example`, `LICENSE`, `README.md`) | evidence: .github/workflows/ci.yml

## M1: Backend Skeleton, Auth, Schema & Deploy
- [x] T-M1-01 | P0 | FR-02/NFR-01 | FastAPI backend with all 13 SQLAlchemy 2 models + Alembic migration `0001_initial_schema.py` (deferrable FK, approved-version trigger, deny-all RLS, Postgres rate limiter) | evidence: backend/migrations/versions/0001_initial_schema.py
- [x] T-M1-02 | P0 | FR-02 | Supabase JWT JWKS verification, `current_user`, `require_admin`, cross-tenant 404 guard, Section 7.1 error model, `/health` & `/ready` | evidence: backend/app/auth.py
- [x] T-M1-03 | P0 | FR-01/FR-02 | Next.js App Router + Tailwind + XenoSites Design System landing page, login/signup, protected dashboard | evidence: frontend/src/app/page.tsx
- [x] T-M1-04 | P0 | M1 | Execute FastAPI pytest suite (6/6 passed + ruff clean) | evidence: backend/tests/test_security_and_core.py
- [ ] T-M1-05 | P0 | G5 | Deploy live skeleton to Vercel + Render with verified `/health` (blocked by B-02, B-04 / H-01, H-03) | evidence: docs/decisions.md

## M2: Core UI, Structured Intake & Allowlisted Renderer
- [x] T-M2-01 | P0 | FR-03 | Category-specific intake validation for all 5 categories + 5-step wizard UI | evidence: frontend/src/lib/__tests__/core.test.ts
- [x] T-M2-02 | P0 | FR-04/NFR-01 | Media upload endpoint (5 MB limit, JPG/PNG/WebP magic-byte check, reject SVG/executables, rights_confirmed) | evidence: frontend/src/app/api/v1/media/route.ts
- [x] T-M2-03 | P0 | FR-10/FR-14 | Allowlisted section renderer with output escaping, URL scheme allowlist, desktop + 375px mobile preview | evidence: frontend/src/components/PublicSiteRenderer.tsx
- [x] T-M2-04 | P0 | AI-01 | Dataset manifest schema, labeling guidelines, synthetic training seed, empty non-synthetic test template (H-04) | evidence: ai/datasets/

## M3: Business Classifier (AI-01)
- [x] T-M3-01 | P0 | FR-06 | `POST /api/v1/ai/classify` with confidence, alternatives, abstention threshold (0.62), and override logging | evidence: frontend/src/lib/__tests__/core.test.ts
- [x] T-M3-02 | P0 | AI-01 | `ai/train.py` TF-IDF + LogisticRegression + 3 baselines + zero-synthetic-in-test assertion + calibration/ECE script | evidence: ai/train.py
- [ ] T-M3-03 | P0 | AI-01 | Run final classifier evaluation on frozen non-synthetic test set (blocked by B-01, H-04) | evidence: docs/evidence/classification/

## M4: 15 Templates & Recommender (AI-02)
- [x] T-M4-01 | P0 | FR-07 | 15 template variants (3 per category) with distinct palettes, layouts, features, and metadata | evidence: frontend/src/lib/templates.ts
- [x] T-M4-02 | P0 | FR-07 | `POST /api/v1/ai/recommend` with eligibility filtering, similarity score labeling, matched attributes, and rationale | evidence: frontend/src/lib/__tests__/core.test.ts
- [x] T-M4-03 | P0 | AI-02 | `ai/recommend.py` evaluation harness (random, category-only, style-tag-only baselines; Top-1, Top-3, MRR, NDCG@3) + H-05 labeling template | evidence: ai/recommend.py

## M5: Generation & Quality Inspector (AI-03 + AI-04)
- [x] T-M5-01 | P0 | FR-08 | `POST /api/v1/ai/generate` (Idempotency-Key, 202, quota enforcement, Gemini adapter with prompt-injection data wrapping) + `GET /api/v1/ai/jobs/[id]` | evidence: frontend/src/app/api/v1/ai/generate/route.ts
- [x] T-M5-02 | P0 | FR-09 | Deterministic Quality Inspector (blocking vs advisory, fact-preservation checks, scheme allowlist, one-click restore in editor) | evidence: frontend/src/lib/__tests__/core.test.ts
- [x] T-M5-03 | P0 | AI-03/AI-04 | Versioned prompts (`ai/prompts/`) + generation & independent seeded-defect inspector evaluation scripts + H-06 human rating sheet | evidence: docs/evidence/generation/inspector_seeded_metrics.json

## M6: Editor, Publishing, TEST MODE Billing & Admin
- [x] T-M6-01 | P0 | FR-10 | 3-pane editor with immutable draft revisions (`expectedRevision` -> 409) and gated approval | evidence: frontend/src/app/editor/[id]/page.tsx
- [x] T-M6-02 | P0 | FR-11 | TEST MODE billing catalog, `checkout` -> `pending`, `test-complete` -> `active`/`failed`, unique `eventId` deduplication | evidence: frontend/src/app/api/v1/subscriptions/test-complete/route.ts
- [x] T-M6-03 | P0 | FR-12/FR-14 | Atomic publish/unpublish, `/s/[slug]` snapshot SSR (404 for drafts), honeypot + rate-limited visitor enquiry form | evidence: frontend/src/app/s/[slug]/page.tsx
- [x] T-M6-04 | P0 | FR-15 | Admin role guard (`403` non-admin) and platform operations console | evidence: frontend/src/app/admin/page.tsx
- [x] T-M6-05 | P1 | FR-13 | Rollback to prior approved revision through the same publish gate | evidence: frontend/src/app/api/v1/websites/[id]/rollback/route.ts

## M7 & M8: Evaluation, Security, E2E & Finalize
- [x] T-M7-01 | P0 | NFR-04 | Usability study protocol & analysis toolkit (H-07 data cells left empty) | evidence: docs/evidence/usability/
- [x] T-M7-02 | P0 | M7 | Playwright E2E + axe accessibility scan across 15 templates (5/5 E2E flows passed, 21 pages scanned, 0 WCAG A/AA violations) | evidence: docs/evidence/e2e/e2e_a11y_summary.md
- [ ] T-M8-01 | P0 | G1/G7 | Capstone proposal (1–2 pages) and final report (3–5 pages) populated strictly from real evidence (PENDING until H-01..H-07 complete) | evidence: docs/report/
