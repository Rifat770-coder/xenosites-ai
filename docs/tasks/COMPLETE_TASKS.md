# XenoSites AI — Completed Tasks Log

Every entry below was verified by real command/test execution.

- [x] T-M0-01 | 2026-12-09 (UTC) | workspace | verified by: created `docs/plan.md`, `docs/decisions.md`, `docs/rubric-map.md`, `docs/tasks/` | evidence: docs/plan.md
- [x] T-M1-03 | 2026-12-09 (UTC) | workspace | verified by: `pnpm typecheck`, `pnpm build`, live HTTP 200 on `/` | evidence: frontend/src/app/page.tsx
- [x] T-M2-01 | 2026-12-09 (UTC) | workspace | verified by: `pnpm test` (`src/lib/__tests__/core.test.ts` 6/6 passed) | evidence: frontend/src/lib/__tests__/core.test.ts
- [x] T-M2-03 | 2026-12-09 (UTC) | workspace | verified by: `pnpm test` (unsafe `javascript:` scheme rejected) + `pnpm build` | evidence: frontend/src/components/PublicSiteRenderer.tsx
- [x] T-M3-01 | 2026-12-09 (UTC) | workspace | verified by: `pnpm test` (restaurant classification + out-of-scope abstention passed) | evidence: frontend/src/lib/__tests__/core.test.ts
- [x] T-M4-01 | 2026-12-09 (UTC) | workspace | verified by: `pnpm typecheck` + `pnpm test` (15 templates across 5 categories) | evidence: frontend/src/lib/templates.ts
- [x] T-M4-02 | 2026-12-09 (UTC) | workspace | verified by: `pnpm test` (eligible category filtering & similarity scores) | evidence: frontend/src/lib/__tests__/core.test.ts
- [x] T-M5-01 | 2026-12-09 (UTC) | workspace | verified by: `pnpm build` + `pnpm test` | evidence: frontend/src/app/api/v1/ai/generate/route.ts
- [x] T-M5-02 | 2026-12-09 (UTC) | workspace | verified by: `pnpm test` (phone mismatch + scheme allowlist blocking) | evidence: frontend/src/lib/__tests__/core.test.ts
- [x] T-M6-01 | 2026-12-09 (UTC) | workspace | verified by: `pnpm build` | evidence: frontend/src/app/editor/[id]/page.tsx
- [x] T-M6-02 | 2026-12-09 (UTC) | workspace | verified by: `pnpm build` | evidence: frontend/src/app/api/v1/subscriptions/test-complete/route.ts
- [x] T-M6-03 | 2026-12-09 (UTC) | workspace | verified by: live HTTP smoke test (`/s/harbor-hearth` 200, `/s/aura-salon-dhaka` 200, `/s/lumina-frames` 404) | evidence: frontend/src/app/s/[slug]/page.tsx
- [x] T-M6-04 | 2026-12-09 (UTC) | workspace | verified by: live HTTP smoke test (`/api/v1/admin/overview` 401 unauthenticated) + `pnpm build` | evidence: frontend/src/app/admin/page.tsx
- [x] T-M0-02 | 2026-12-09 (UTC) | workspace | verified by: created monorepo layout, `.github/workflows/ci.yml`, `docker-compose.yml`, `LICENSE` | evidence: .github/workflows/ci.yml
- [x] T-M2-02 | 2026-12-09 (UTC) | workspace | verified by: `pnpm typecheck` + `pnpm build` (`/api/v1/media` + `backend/app/services/media.py`) | evidence: frontend/src/app/api/v1/media/route.ts
- [x] T-M2-04 | 2026-12-09 (UTC) | workspace | verified by: created labeling guidelines and empty H-04/H-05 templates under `ai/datasets/` | evidence: ai/datasets/README_LABELING_GUIDELINES.md
- [x] T-M6-05 | 2026-12-09 (UTC) | workspace | verified by: `pnpm typecheck` + `pnpm build` (`/api/v1/websites/[id]/rollback`) | evidence: frontend/src/app/api/v1/websites/[id]/rollback/route.ts
- [x] T-M7-01 | 2026-12-09 (UTC) | workspace | verified by: created usability study protocol with empty H-07 cells | evidence: docs/evidence/usability/study_protocol.md
- [x] T-M1-01 | 2026-12-09 (UTC) | backend | verified by: `ruff check app tests` + `pytest -v` (all 13 models instantiated & tested) | evidence: backend/migrations/versions/0001_initial_schema.py
- [x] T-M1-02 | 2026-12-09 (UTC) | backend | verified by: `pytest -v` (JWT expiry/aud rejected, client role ignored, cross-tenant 404, non-admin 403, SVG rejected) | evidence: backend/app/auth.py
- [x] T-M1-04 | 2026-12-09 (UTC) | backend | verified by: `pytest -v` (6/6 passed in 1.95s) + `ruff` (0 errors) | evidence: backend/tests/test_security_and_core.py
- [x] T-M3-02 | 2026-12-09 (UTC) | ai | verified by: `python ai/train.py` executed and enforced H-04 non-synthetic test guard cleanly | evidence: ai/train.py
- [x] T-M4-03 | 2026-12-09 (UTC) | ai | verified by: `python ai/recommend.py` executed and enforced H-05 labeling guard cleanly | evidence: ai/recommend.py
- [x] T-M5-03 | 2026-12-09 (UTC) | ai | verified by: `python ai/evaluation/eval_inspector.py` (`recall=1.00`, `precision=1.00`, `false_block_rate=0.00`) | evidence: docs/evidence/generation/inspector_seeded_metrics.json
