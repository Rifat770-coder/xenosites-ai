# XenoSites AI — Master Implementation Plan & Traceability Matrix

Source of truth: `docs/XenoSites AI - Project Blueprint and SRS v1.1.docx`

## 1. Requirements Traceability (FR / NFR / AI)

| ID | Pri | Requirement | Planned / Implemented Files | Tests | Evidence Path |
| --- | --- | --- | --- | --- | --- |
| FR-01 | P0 | Public landing page with product, templates, pricing, 2 sample sites | `frontend/src/app/page.tsx` | Smoke HTTP 200 | `docs/evidence/ui/` |
| FR-02 | P0 | Auth (register/login/logout), server-assigned roles only | `backend/app/auth.py`, `frontend/src/app/api/v1/auth/*`, `frontend/src/app/login/page.tsx` | `backend/tests/test_security_and_core.py` | `docs/evidence/security/` |
| FR-03 | P0 | Category-specific structured intake (5 categories) + validation | `backend/app/schemas.py`, `frontend/src/lib/intake-validation.ts`, `frontend/src/app/wizard/new/page.tsx` | `frontend/src/lib/__tests__/core.test.ts` | `docs/evidence/ui/` |
| FR-04 | P0 | Asset upload (5 MB, JPG/PNG/WebP, magic-byte, re-encode, EXIF strip, rights checkbox) | `backend/app/services/media.py`, `frontend/src/app/api/v1/media/route.ts` | `backend/tests/test_security_and_core.py` | `docs/evidence/security/` |
| FR-05 | P1 | AI extraction from free text / menu photo/PDF | Deferred until P0 evidenced | — | `docs/evidence/extraction/` |
| FR-06 | P0 | Business classification (6 classes) + abstention + override log | `ai/train.py`, `backend/app/main.py`, `frontend/src/lib/ai/classifier.ts` | `core.test.ts`, `ai/train.py` | `docs/evidence/classification/` |
| FR-07 | P0 | Template recommendation (15 variants, similarity score, eligibility filter) | `ai/recommend.py`, `frontend/src/lib/templates.ts`, `frontend/src/lib/ai/recommender.ts` | `core.test.ts`, `ai/recommend.py` | `docs/evidence/recommendation/` |
| FR-08 | P0 | Async generation job (`Idempotency-Key`, 202, polling, quota, Gemini adapter) | `ai/prompts/generate_v1.1.txt`, `backend/app/main.py`, `frontend/src/lib/ai/generator.ts` | `core.test.ts`, `ai/evaluation/eval_generation.py` | `docs/evidence/generation/` |
| FR-09 | P0 | Quality inspector (deterministic blocking + advisory LLM review) | `ai/prompts/inspect_v1.1.txt`, `frontend/src/lib/ai/inspector.ts`, `ai/evaluation/eval_inspector.py` | `core.test.ts`, `eval_inspector.py` | `docs/evidence/generation/` |
| FR-10 | P0 | Preview & editor (desktop + 375px mobile, immutable revisions, 409 conflict) | `frontend/src/app/editor/[id]/page.tsx`, `frontend/src/app/api/v1/websites/[id]/route.ts` | Integration tests | `docs/evidence/ui/` |
| FR-11 | P0 | TEST MODE plans & server-side checkout with event deduplication | `frontend/src/app/publish/[id]/page.tsx`, `frontend/src/app/api/v1/subscriptions/*` | Integration tests | `docs/evidence/billing/` |
| FR-12 | P0 | Atomic publish/unpublish, version history, enquiries list | `frontend/src/app/api/v1/websites/[id]/publish/route.ts`, `unpublish/route.ts` | Integration tests | `docs/evidence/publishing/` |
| FR-13 | P1 | Rollback to prior approved revision through publish gate | `frontend/src/app/api/v1/websites/[id]/rollback/route.ts` | Integration tests | `docs/evidence/publishing/` |
| FR-14 | P0 | Public `/s/[slug]` snapshot renderer + honeypot rate-limited enquiry form | `frontend/src/app/s/[slug]/page.tsx`, `frontend/src/components/PublicSiteRenderer.tsx` | Smoke + security tests | `docs/evidence/publishing/` |
| FR-15 | P0/P1 | Admin role guard + aggregate error counts (P0); template/site views (P1) | `frontend/src/app/admin/page.tsx`, `frontend/src/app/api/v1/admin/*`, `backend/app/main.py` | `test_security_and_core.py` | `docs/evidence/security/` |
| FR-16 | P1 | Bangla (`bn`) locale + Noto Sans Bengali font | `frontend/src/app/layout.tsx`, `frontend/src/lib/ai/generator.ts` | Evaluated separately | `docs/evidence/generation/` |
| FR-17 | P1 | SEO title/description, Open Graph, LocalBusiness JSON-LD | `frontend/src/app/s/[slug]/page.tsx` | HTML check | `docs/evidence/publishing/` |
| FR-18 | P1 | Unlisted preview link (expiring, revocable) | `backend/app/models.py` (`preview_links`) | Pending P1 | — |
| FR-19 | P2 | Change requests, advanced analytics, live payments, custom domains | **NEVER BUILD (P2)** | — | — |
| NFR-01 | P0 | Security: JWT verification, 404 cross-tenant, scheme allowlist, magic-byte upload, DB rate limit | `backend/app/auth.py`, `backend/app/rate_limit.py`, `backend/app/services/media.py`, `frontend/src/lib/ai/inspector.ts` | `test_security_and_core.py`, `core.test.ts` | `docs/evidence/security/` |
| NFR-02 | P0 | Privacy: private/public separation, redacted AI logs, retention policy | `backend/app/models.py`, `docs/decisions.md` | Unit checks | `docs/evidence/security/` |
| NFR-03 | P0 | Reliability: atomic publish, idempotent jobs/checkout, `/health`, `/ready` | `backend/app/main.py`, `frontend/src/app/api/v1/health/route.ts` | Smoke + integration | `docs/evidence/deployment/` |
| NFR-04 | P0 | Accessibility & mobile-first (375px & desktop, labelled controls, 4.5:1 contrast) | `frontend/tailwind.config.ts`, `frontend/src/app/**/*.tsx` | Playwright + axe | `docs/evidence/ui/` |

## 2. Capstone Rubric Mapping (100 Marks)

| Criterion | Marks | Primary Evidence |
| --- | --- | --- |
| Problem Definition | 10 | `docs/proposal/` (pending M8), SRS Section 2 |
| Frontend | 10 | `frontend/`, 375px + desktop screenshots, usability study (`H-07`) |
| Backend | 15 | `backend/`, Alembic migration `0001_initial_schema.py`, OpenAPI `/docs`, tenant-isolation tests |
| AI Integration | 25 | `ai/train.py`, `ai/recommend.py`, `ai/prompts/`, `ai/evaluation/`, `docs/evidence/` |
| Deployment | 10 | Live Vercel + Render URLs (`H-03`), `/health`, 2 published tenant sites |
| Git / GitHub | 10 | `.github/workflows/ci.yml`, conventional commits, `README.md`, release tag |
| Documentation & Report | 15 | `docs/proposal/`, `docs/report/`, `docs/decisions.md`, `docs/rubric-map.md` |
| Innovation & Impact | 5 | Fact-grounded generation + deterministic quality gate + usability study (`H-07`) |
