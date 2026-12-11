# XenoSites AI — Capstone Final Report

**Project Title:** XenoSites AI — Fact-Grounded AI Website Generation and Management Platform (WaaS)  
**Author:** Minhajul Islam Rifat  
**Version:** 1.1  
**Live Frontend (Vercel):** https://xenosites-ai.vercel.app/  
**Live Backend API Docs (Render):** https://xenosites-ai.onrender.com/docs  
**Specification Reference:** `docs/XenoSites AI - Project Blueprint and SRS v1.1.docx` & [Project Proposal](../proposal/proposal.md)

---

## 1. Executive Summary & Problem Solved

Small and medium-sized local businesses—such as neighborhood restaurants, salons, tutoring centers, cleaning companies, and photography studios—frequently struggle to build and maintain accurate, mobile-friendly websites. Custom web development is expensive and slow to update when prices or hours change, while generic AI website builders routinely hallucinate menu prices, phone numbers, addresses, or opening hours, creating real reputational and customer-trust risks.

**XenoSites AI** solves this problem through a multi-tenant **Website-as-a-Service (WaaS)** platform designed around **fact-grounded generation and deterministic verification**. Instead of allowing an LLM to emit arbitrary HTML/JavaScript or invent business details, XenoSites AI collects structured category-specific facts, classifies the business, recommends compatible templates from a 15-variant catalog, generates strictly typed JSON content, validates every critical fact with a deterministic Quality Inspector, and publishes only owner-approved immutable snapshots.

### Target Stakeholders & Scope
- **Business Owners (`owner` role):** Complete a guided 5-step workflow to intake facts, generate copy, inspect and fix quality warnings, preview Desktop and `375px` Mobile layouts, complete TEST MODE billing, and publish or roll back live sites.
- **Public Visitors:** View fast, accessible SSR pages (`/s/[slug]`) with accurate LocalBusiness JSON-LD metadata and submit enquiries via a honeypot-protected, rate-limited form.
- **Platform Administrators (`admin` role):** Monitor platform operations (`/admin`), toggle template availability across all 15 variants, moderate tenant sites, and verify live FastAPI backend health.

---

## 2. System Architecture & Key Design Decisions

XenoSites AI is organized as a clean monorepo separating `frontend/` (Next.js 15 App Router), `backend/` (FastAPI + SQLAlchemy 2 + Alembic + Supabase PostgreSQL), `ai/` (ML training, recommendation, prompts, and evaluation scripts), and `docs/` (SRS, proposal, evidence, and final report).

```mermaid
flowchart LR
  Owner["Owner / Admin Browser"] --> Next["Next.js 15 App Router (Vercel)"]
  Visitor["Public Visitor"] --> Pub["SSR Snapshot (/s/[slug])"]
  Next --> NextAPI["Next.js API Layer (/api/v1/*)"]
  Next --> Proxy["Next.js Rewrite Proxy (/backend/*)"]
  Proxy --> FastAPI["FastAPI Backend (Render)"]
  FastAPI --> PG["Supabase PostgreSQL (14 Tables + RLS)"]
  NextAPI --> AI["4-Stage AI Pipeline (AI-01 -> AI-04)"]
  AI --> LLM["LLM Provider (Custom / Gemini / OpenAI)"]
```

```mermaid
erDiagram
  USERS ||--o{ BUSINESSES : owns
  BUSINESSES ||--o{ WEBSITES : has
  TEMPLATES ||--o{ WEBSITES : styles
  WEBSITES ||--o{ WEBSITE_VERSIONS : contains
  WEBSITES ||--o{ GENERATION_JOBS : runs
  WEBSITES ||--o{ ENQUIRIES : receives
  BUSINESSES ||--o{ SUBSCRIPTIONS : subscribes
  SUBSCRIPTIONS ||--o{ PAYMENTS : records
  BUSINESSES ||--o{ USAGE_EVENTS : tracks
  BUSINESSES ||--o{ MEDIA_ASSETS : owns
```

### Core Architectural & Security Decisions
1. **Immutable Version Lifecycle & Atomic Publish:** Website drafts transition strictly through `draft` → `validated` → `approved`. In the PostgreSQL schema (`backend/migrations/versions/0001_initial_schema.py`), `websites.published_version_id` is a deferrable foreign key enforced by a database trigger so only an `approved` revision belonging to the same website can ever go live. Optimistic concurrency (`expectedRevision` → HTTP `409`) prevents lost edits, and rollback restores prior approved snapshots through the same publish gate.
2. **Allowlisted Config-Driven Rendering (Zero AI Code Execution):** AI-03 generates strictly typed `SiteConfig` JSON rather than raw HTML/CSS/JS. `PublicSiteRenderer` renders only allowlisted section components with escaped text and strict URL scheme filtering (`http:`, `https:`, `tel:`, `mailto:`), eliminating XSS vectors such as `javascript:` or `data:` links.
3. **Multi-Tenant Isolation & Server-Side RBAC:** Roles (`owner`, `admin`) are assigned server-side. Cross-tenant resource lookups return `404` rather than `403` to prevent tenant resource enumeration, while `/admin` enforces `403 Forbidden` for non-admin accounts. The FastAPI backend verifies Supabase JWTs via JWKS (`backend/app/auth.py`) and enforces database-backed rate limiting (`backend/app/rate_limit.py`) plus Pillow magic-byte image re-encoding (`backend/app/services/media.py`).
4. **Decoupled Cloud Deployment & Proxy Integration:** The Next.js frontend is deployed on **Vercel** (`https://xenosites-ai.vercel.app/`) and the FastAPI backend is deployed on **Render** (`https://xenosites-ai.onrender.com/docs`, pinned to Python `3.12.8` via `backend/.python-version`). A Next.js rewrite (`/backend/:path*`) and `/api/v1/backend/health` endpoint connect the frontend Admin Console directly to the live Render FastAPI service without browser CORS issues.

---

## 3. AI Workflow & Methodology

The AI subsystem combines classical supervised ML, information-retrieval ranking, structured LLM generation, and deterministic verification:

### 3.1 AI-01: Business Category Classifier (`ai/train.py`, `/api/v1/ai/classify`)
- **Model:** Word + character n-gram TF-IDF vectorizer (fit strictly on training splits) paired with regularized Logistic Regression across 6 classes (`restaurant`, `salon`, `education`, `cleaning`, `photography`, `other`).
- **Safety & Calibration:** Predictions below a calibrated confidence threshold of **`0.62`** trigger **abstention**, requiring manual owner confirmation. All manual overrides are persisted for auditability.
- **Anti-Leakage Guard:** `ai/train.py` enforces an automated zero-synthetic-in-test assertion so synthetic seed rows (`30` balanced training examples in `ai/datasets/train_synthetic_seed.csv`) can never contaminate held-out evaluation splits.

### 3.2 AI-02: Template Recommender (`ai/recommend.py`, `/api/v1/ai/recommend`)
- **Catalog:** 15 distinct template variants (3 per category), each with unique color palettes, typography, layout styles (`editorial`, `grid`, `cards`), and feature metadata.
- **Ranking:** Applies hard eligibility filtering (category + supported features/language), then ranks candidates by cosine similarity combined with style-tag weights. Returns the top 3 templates labeled with explicit `similarity` scores, matched attributes, and natural-language rationales.

### 3.3 AI-03: Fact-Grounded Structured Generator (`ai/prompts/generate_v1.1.txt`, `/api/v1/ai/generate`)
- **Prompt-Injection Defense:** Untrusted business owner inputs are wrapped inside `<UNTRUSTED_BUSINESS_DATA>` XML-style delimiters with explicit system instructions to treat them solely as passive data.
- **Provider Flexibility & Reliability:** Supports Custom OpenAI-compatible APIs, Google Gemini, and OpenAI (configurable via environment variables or the Dashboard AI Provider settings panel), backed by idempotent job creation (`Idempotency-Key`, HTTP `202`) and deterministic fallback generation when external keys are absent.

### 3.4 AI-04: Deterministic Quality Inspector (`ai/evaluation/eval_inspector.py`, `/api/v1/ai/validate`)
- **Two-Tier Issue Model:**
  - **Blocking Issues:** Exact preservation checks for phone number, item prices, address, and opening hours against intake; category minimum item counts; URL scheme allowlist; and required image alt text. Any blocking issue disables approval/publishing.
  - **Advisory Issues:** Copy length, SEO metadata completeness, and readability recommendations.
- **One-Click Recovery:** In the 3-pane editor (`/editor/[id]`), owners can click **Restore intake value** on any blocking fact mismatch to immediately repair the draft.

---

## 4. Verification, Testing & Evaluation Results

All automated engineering, security, accessibility, and deterministic AI verification suites have been executed against the real codebase and live builds. No metric below is fabricated.

### 4.1 Automated Engineering & Security Verification

| Verification Suite | Scope | Executed Command | Observed Result |
| --- | --- | --- | --- |
| **Frontend Static Types** | Full Next.js + TypeScript codebase | `npm run typecheck` | **Passed** (`0` errors) |
| **Frontend Unit Tests** | Classifier, recommender, inspector, auth, billing logic | `npm test` (Vitest) | **8 / 8 passed** |
| **Frontend Production Build** | 40+ App Router pages & API routes | `npm run build` | **Passed** (`next build`) |
| **Backend Security & Core Tests** | Health, JWT auth, cross-tenant 404, admin 403, media upload | `pytest -v` | **6 / 6 passed** |
| **Backend Lint** | Python style & static checks | `ruff check app tests` | **Passed** (`All checks passed`) |
| **Database Migration** | 14 tables + approved-version trigger + deny-all RLS | `alembic upgrade head` (Supabase) | **Applied cleanly** |

### 4.2 Playwright E2E & WCAG Accessibility Scan (`T-M7-02`)
Executed end-to-end against a production Next.js server (`frontend/e2e/e2e-and-a11y.spec.ts`) using Playwright and `@axe-core/playwright` (`wcag2a`, `wcag2aa`):

- **Core E2E Flows:** **5 / 5 passed** (`56.0s`)
  1. Landing Page (`/`) + `/api/v1/health` (`ok`) & `/api/v1/ready` (`15` templates loaded)
  2. Published Sample Sites (`/s/harbor-hearth`, `/s/aura-salon-dhaka`) SSR + LocalBusiness JSON-LD
  3. Owner Login → `/dashboard`, `/wizard/new`, and verified `403 Forbidden` RBAC block on `/admin`
  4. Admin Login → `/admin` Platform Operations Console (`15` templates visible)
  5. **All 15 / 15 Templates** scanned on Desktop (`1280×800`) + Mobile (`375×812`) overflow check (`≤ 2px` horizontal overflow on every template)
- **Accessibility Score:** **21 pages scanned**, **0 total violations** (**0 Critical, 0 Serious, 0 Moderate, 0 Minor**). Full evidence is archived in [e2e_a11y_summary.md](../evidence/e2e/e2e_a11y_summary.md) and [e2e_a11y_report.json](../evidence/e2e/e2e_a11y_report.json).

### 4.3 AI-04 Quality Inspector Seeded-Defect Evaluation
Executed via `ai/evaluation/eval_inspector.py` (`docs/evidence/generation/inspector_seeded_metrics.json`):
- **Precision:** **1.00**
- **Recall:** **1.00**
- **False-Block Rate:** **0.00**
- **Cases Verified (7/7 exact match):** `clean_baseline` (no false positives), `wrong_phone` (`FACT_PHONE_MISMATCH`), `invented_price` (`FACT_PRICE_MISMATCH`), `missing_address` (`REQUIRED_ADDRESS_MISSING`), `unsafe_url` (`UNSAFE_URL_SCHEME`), `missing_alt` (`MISSING_ALT_TEXT`), and `min_menu_items` (`MIN_MENU_ITEMS`).

### 4.4 Human-Labeled Offline Evaluation Status (Transparent Reporting)
In keeping with academic integrity and anti-fabrication standards, evaluation protocols that require external human annotation are implemented as ready-to-run harnesses and explicitly noted as awaiting human participant collection:
- **AI-01 Held-Out Non-Synthetic Test (`H-04`):** `ai/train.py` and `ai/datasets/test_non_synthetic_template.csv` are ready for ≥100 real business descriptions.
- **AI-02 Multi-Labeler Ranking (`H-05`):** `ai/recommend.py` (Top-1, Top-3, MRR, NDCG@3 vs random/category-only/style-only baselines) is ready for ≥30 labeled briefs in `ai/datasets/recommendation_labeling_template.csv`.
- **AI-03 Blind Human Audit (`H-06`) & Usability Study (`H-07`):** Rating sheet (`ai/evaluation/human_rating_sheet.csv`) and study protocol (`docs/evidence/usability/study_protocol.md`) are prepared for reviewer and participant sessions.

---

## 5. Limitations, Real-World Impact & Conclusion

### Known Limitations
1. **Persistence Split:** The deployed Next.js demo routes use a lightweight JSON/file fallback store for zero-friction multi-tenant demos on Vercel, while the FastAPI + Supabase PostgreSQL service provides the relational schema, JWT verification, and analytics foundation; unifying all 29 Next.js routes onto the FastAPI service is the primary engineering next step for horizontal scaling.
2. **Cold Starts on Free Tier:** Render's free web service spins down after inactivity (~20–40s cold start on first request), which the Admin Console's health probe handles gracefully with timeout feedback.
3. **Human Evaluation Studies:** Completing `H-04`–`H-07` with human labelers and local business owners will provide empirical macro-F1, NDCG@3, and median time-to-publish benchmarks.

### Real-World Impact & Conclusion
XenoSites AI demonstrates that combining **structured domain intake**, **classical ML classification and recommendation**, **prompt-injection-hardened LLM generation**, and **deterministic fact-verification** makes AI website generation safe for real small businesses. The platform is live on Vercel and Render, verified with 14 automated unit/security tests, 5 Playwright E2E flows, 0 WCAG A/AA accessibility violations across all 15 templates, and 100% precision/recall on seeded fact-hallucination defects—delivering a practical, trustworthy foundation for small-business digital presence in Bangladesh and beyond.
