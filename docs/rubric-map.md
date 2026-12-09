# XenoSites AI — Capstone Rubric Traceability Map

| Rubric Criterion | Marks | Status | Linked Files & Evidence |
| --- | --- | --- | --- |
| Problem Definition | 10 | In Progress | `docs/XenoSites AI - Project Blueprint and SRS v1.1.docx`, `docs/plan.md` (Proposal pending M8) |
| Frontend | 10 | Implemented (P0) | `frontend/src/app/` (9 screens), `frontend/src/components/PublicSiteRenderer.tsx`, `frontend/src/lib/templates.ts` (15 variants). Screenshots & `H-07` usability study pending. |
| Backend | 15 | Implemented (Code Ready) | `backend/app/main.py`, `backend/app/models.py` (13 tables), `backend/migrations/versions/0001_initial_schema.py`, `backend/app/auth.py`, `backend/app/rate_limit.py`, `frontend/src/app/api/v1/*`. Live Postgres test pending `B-01`/`H-01`. |
| AI Integration | 25 | Harness Ready | `ai/train.py`, `ai/recommend.py`, `ai/prompts/`, `ai/evaluation/`, `frontend/src/lib/ai/*`. Real held-out evaluation pending `B-01` (Python) and `H-02`/`H-04`/`H-05`/`H-06`. |
| Deployment | 10 | Blocked (`H-03`) | `docker-compose.yml`, `.env.example`, `README.md`. Live URLs pending Vercel/Render credentials (`H-03`). |
| Git / GitHub | 10 | In Progress | `.github/workflows/ci.yml`, `README.md`, `LICENSE`. |
| Documentation & Report | 15 | In Progress | `docs/plan.md`, `docs/decisions.md`, `docs/rubric-map.md`, `docs/tasks/`. Final report pending real evaluation evidence. |
| Innovation & Impact | 5 | In Progress | Fact-grounded generator + deterministic blocking inspector + immutable snapshots + Bangla support. Usability study (`H-07`) pending. |
