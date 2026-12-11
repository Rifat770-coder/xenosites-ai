# XenoSites AI — Fact-Grounded AI Website Builder (v1.1)

![XenoSites AI — Fact-Grounded AI Website Builder](docs/screenshots/hero-banner.jpg)

XenoSites AI is a multi-tenant Website-as-a-Service (WaaS) platform that helps small businesses (restaurants, salons, tutoring centers, cleaning services, and photography studios) create, verify, and publish trustworthy, mobile-responsive websites in English or Bangla (`en` / `bn`) without coding—while preventing AI hallucinations of critical business facts such as prices, phone numbers, addresses, and opening hours.

## Live Deployment
- **Frontend Application (Vercel):** https://xenosites-ai.vercel.app/
- **Backend API Documentation (Render Swagger UI):** https://xenosites-ai.onrender.com/docs
- **Backend Health Check:** https://xenosites-ai.onrender.com/health

---

## System Architecture & Tech Stack
- **Frontend (`frontend/`):** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, allowlisted config-driven section renderer (`PublicSiteRenderer`), Zod validation, Vitest, Playwright + `@axe-core/playwright`.
- **Backend (`backend/`):** FastAPI, Pydantic v2, SQLAlchemy 2, Alembic (14-table PostgreSQL schema on Supabase), Supabase Auth JWT JWKS verification, Pillow image re-encoding & magic-byte validation, Postgres-backed rate limiting.
- **AI / ML (`ai/` & `frontend/src/lib/`):** Scikit-learn TF-IDF + Logistic Regression classifier (`ai/train.py`), cosine-similarity template recommender (`ai/recommend.py`), multi-provider structured LLM generator (Custom OpenAI-compatible / Gemini / OpenAI), and deterministic Quality Inspector (`ai/evaluation/eval_inspector.py`).

---

## AI Models & Methodology

XenoSites AI integrates four distinct AI/ML modules into a single fact-grounded pipeline:

1. **AI-01 — Business Category Classifier (`/api/v1/ai/classify`, `ai/train.py`):**
   - Uses word + character n-gram TF-IDF features with Logistic Regression across 6 classes (`restaurant`, `salon`, `education`, `cleaning`, `photography`, `other`).
   - Outputs calibrated confidence scores and top alternative categories.
   - Enforces an **abstention threshold (`0.62`)**: low-confidence predictions require explicit owner confirmation, and manual overrides are logged for auditing.
2. **AI-02 — Template Recommender (`/api/v1/ai/recommend`, `ai/recommend.py`):**
   - Filters the 15-template catalog (3 distinct variants per category) by category and feature compatibility.
   - Ranks eligible templates via cosine similarity + style-tag weights, returning the top 3 matches with explicit `similarity` scores, matched attributes, and human-readable rationales.
3. **AI-03 — Fact-Grounded Structured Content Generator (`/api/v1/ai/generate`, `ai/prompts/generate_v1.1.txt`):**
   - Produces strictly typed JSON (`SiteConfig`)—never raw HTML or executable JavaScript—from verified structured business intake.
   - Wraps untrusted user text inside `<UNTRUSTED_BUSINESS_DATA>` boundaries to resist prompt injection.
   - Supports Custom OpenAI-compatible endpoints, Google Gemini, and OpenAI, with idempotent job tracking (`Idempotency-Key`).
4. **AI-04 — Deterministic Quality Inspector (`/api/v1/ai/validate`, `ai/evaluation/eval_inspector.py`):**
   - Cross-checks generated copy against the owner's intake to catch fabricated or altered phone numbers, prices, addresses, opening hours, missing alt text, category minimums, and unsafe URL schemes (`javascript:`, `data:`).
   - Separates **Blocking** issues (preventing approval/publish) from **Advisory** suggestions, with one-click **Restore intake value** in the editor.
   - Verified at **1.00 precision, 1.00 recall, and 0.00 false-block rate** on seeded defect cases (`docs/evidence/generation/inspector_seeded_metrics.json`).

---

## Features Implemented
- **Public Landing Page (`/`):** Product overview, 5-category / 15-template showcase, TEST MODE pricing tiers (Basic \$9, Professional \$29, Premium \$49), live sample site links (`/s/harbor-hearth`, `/s/aura-salon-dhaka`), and template preview pages (`/templates/[id]`).
- **Multi-Tenant Auth (`/login`, `/signup`):** Server-signed HTTP-only session cookies, server-assigned roles (`owner` / `admin`), and cross-tenant `404` isolation.
- **Owner Dashboard (`/dashboard`):** KPI summary, status filters, search, 15-template catalog, AI Provider settings, TEST MODE plan upgrades, and Visitor Enquiries inbox.
- **5-Step Creation & Publishing Flow:**
  1. Structured Business Intake (`/wizard/new`) with category-specific facts & rights confirmation.
  2. AI-01 Classification + manual override support.
  3. AI-02 Top-3 Template Recommendation.
  4. AI-03 Generation + AI-04 Quality Inspector in the 3-pane Editor (`/editor/[id]`) with immutable draft revisions (`expectedRevision` conflict check) and Desktop / `375px` Mobile preview.
  5. TEST MODE Billing & Atomic Publish / Rollback (`/publish/[id]`).
- **Public Site Renderer (`/s/[slug]`):** Allowlisted section components, escaped output, URL scheme allowlist, LocalBusiness JSON-LD, and honeypot + rate-limited Visitor Enquiry form.
- **Admin Console (`/admin`):** Role-guarded (`403` for non-admins) platform operations dashboard, template toggles, tenant moderation, and live FastAPI backend health indicator.

---

## Screenshots

### Landing Page (`/`)
![Landing Page](docs/screenshots/01-landing-page.png)

### Owner Dashboard (`/dashboard`)
![Owner Dashboard](docs/screenshots/02-owner-dashboard.png)

### Business Intake Wizard (`/wizard/new`)
![Business Intake Wizard](docs/screenshots/03-intake-wizard.png)

### Published Public Site (`/s/harbor-hearth`)
![Published Site](docs/screenshots/04-published-site.png)

### Admin Operations Console (`/admin`)
![Admin Console](docs/screenshots/05-admin-console.png)

### FastAPI Backend Swagger Docs (`/docs`)
![FastAPI Swagger Docs](docs/screenshots/06-fastapi-docs.png)

---

## Local Setup Instructions

### 1. Environment Configuration
Copy `.env.example` to `frontend/.env.local` and/or `backend/.env`, then configure your `SESSION_SECRET`, `DATABASE_URL` (`postgresql+psycopg://...`), `BACKEND_API_URL`, and optional LLM provider keys (`LLM_PROVIDER`, `CUSTOM_API_*`, `GEMINI_API_KEY`, or `OPENAI_API_KEY`).

### 2. Run Frontend (Next.js)
```bash
cd frontend
pnpm install
pnpm dev
```
Open `http://localhost:3000`.

### 3. Run Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Open Swagger API Docs at `http://localhost:8000/docs` and health check at `http://localhost:8000/health`.

*(Alternatively, run PostgreSQL + Backend together via `docker compose up --build`.)*

---

## Usage Instructions (Demo Walkthrough)

Use any of the seeded demo accounts on `/login`:
- **Owner 1 (Pro):** `elena@harborhearth.co` / `password123`
- **Owner 2 (Basic):** `rafiq@dhakaclean.bd` / `password123`
- **Admin:** `admin@xenosites.ai` / `admin123`

1. Sign in as **Owner 1** and open **Dashboard** (`/dashboard`) to inspect existing sites and visitor enquiries.
2. Click **Create New Site** (`/wizard/new`), enter real business details, and observe **AI-01 classification** and **AI-02 top-3 template recommendations**.
3. Generate content in the **Editor** (`/editor/[id]`), inspect **AI-04 Quality Inspector** blocking/advisory checks, and preview Desktop vs `375px` Mobile layouts.
4. Complete **TEST MODE** checkout and publish on `/publish/[id]`, then visit the live public site at `/s/[slug]`.
5. Sign in as **Admin** to manage the 15-template catalog, moderate live sites, and verify live FastAPI backend connectivity on `/admin`.

---

## Verification & Test Results

| Suite | Command | Result |
| --- | --- | --- |
| **Frontend Typecheck** | `cd frontend && npm run typecheck` | Pass (`0` TS errors) |
| **Frontend Unit Tests** | `cd frontend && npm test` | **8/8 passed** (Vitest) |
| **Frontend Production Build** | `cd frontend && npm run build` | Pass (`next build`) |
| **Playwright E2E + axe-core Accessibility** | `cd frontend && npm run test:e2e` | **5/5 flows passed**, **21 pages & 15/15 templates scanned**, **0 WCAG 2.0/2.1 A & AA violations**, `≤ 2px` mobile overflow at `375px` ([report](docs/evidence/e2e/e2e_a11y_summary.md)) |
| **Backend Unit & Security Tests** | `cd backend && pytest -v && ruff check app tests` | **6/6 passed**, Ruff clean |
| **AI-04 Inspector Seeded Evaluation** | `python ai/evaluation/eval_inspector.py` | **1.00 precision, 1.00 recall, 0.00 false-block rate** ([metrics](docs/evidence/generation/inspector_seeded_metrics.json)) |

---

## Capstone Documentation
- **Project Proposal (1–2 pages):** [docs/proposal/proposal.md](docs/proposal/proposal.md)
- **Final Report (3–5 pages):** [docs/report/report.md](docs/report/report.md)
- **E2E & Accessibility Evidence:** [docs/evidence/e2e/e2e_a11y_summary.md](docs/evidence/e2e/e2e_a11y_summary.md)
- **Limitations & Scope:** [docs/evidence/limitations.md](docs/evidence/limitations.md)
