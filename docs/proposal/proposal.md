# XenoSites AI: Capstone Project Proposal

**Project Title**: XenoSites AI — Fact-Grounded AI Website Generation and Management Platform (WaaS)  
**Author**: Minhajul Islam Rifat  
**Specification Reference**: XenoSites AI Project Blueprint & SRS v1.1  

---

## 1. Problem Statement & Stakeholders
Small businesses in Bangladesh and similar markets (restaurants, salons, tutoring centers, cleaning services, photography studios) often lack the budget, technical skills, and time to commission and maintain a professional mobile-friendly website. Freelance developers repeatedly rebuild near-identical pages, while business owners struggle to update prices, hours, or services. Meanwhile, generic AI website builders frequently hallucinate menu prices, opening hours, or contact numbers, creating reputational risk.

| Stakeholder | Role & Primary Need |
| --- | --- |
| **Business Owner** | Creates, edits, verifies, and publishes a trustworthy website from real business facts without coding. |
| **Public Visitor** | Browses accurate hours/prices on mobile (`375px`) or desktop and submits enquiries. |
| **Platform Admin** | Manages template catalog availability, monitors generation failures, and moderates live tenant sites. |

## 2. Proposed Solution & AI Approach
XenoSites AI is a multi-tenant Website-as-a-Service (WaaS) platform powered by four integrated AI modules and an immutable-snapshot publishing workflow:
1. **AI-01 Business Classification (Trained ML)**: TF-IDF (word + character n-grams) + Logistic Regression classifying descriptions across 5 categories (`restaurant`, `salon`, `education`, `cleaning`, `photography`) plus `other`, with calibrated confidence and abstention below threshold (`0.62`) forcing owner confirmation.
2. **AI-02 Template Recommendation**: Filters a 15-template catalog (3 variants per category) by category and feature compatibility, then ranks by cosine similarity + style-tag weights with explicit `similarity` scores and rationales.
3. **AI-03 Fact-Grounded Structured Generation**: Generates typed JSON copy (via Gemini, OpenAI, or any OpenAI-compatible custom API provider) strictly from verified category-intake facts. Untrusted user text is wrapped as passive data to resist prompt injection. The model produces data, never executable code.
4. **AI-04 Quality Inspector**: Runs deterministic blocking checks (exact phone/price/address/hours match against intake, category minimums, URL scheme allowlist blocking `javascript:`/`data:`, alt text) plus advisory copy review. Blocking issues prevent approval and publication.

## 3. Technology Stack & Scope Boundary
- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, allowlisted config-driven section renderer.
- **Backend**: FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, PostgreSQL (Supabase), Supabase Auth JWT (server-only authorization), Postgres-backed rate limiting, Pillow media re-encoding.
- **In Scope (P0)**: 5 categories, 15 templates, auth & cross-tenant `404` isolation, structured intake, magic-byte asset upload, 4 AI modules, 3-pane editor with immutable draft revisions, TEST MODE billing, atomic publish/unpublish, `/s/[slug]` SSR + honeypot enquiries, CI & live deployment.
- **Out of Scope (P2 — Never Built)**: Live payments, custom domains/wildcard DNS, drag-and-drop builder, AI-generated executable code, advanced analytics.

## 4. Measurable Objectives (O1–O6)
- **O1**: Non-technical owner reaches an approved, published, responsive site in a target median of ≤ 15 minutes (evaluated in usability study `H-07`).
- **O2**: Classify business type with target Macro-F1 ≥ 0.85 on non-synthetic test data and abstain when unsure.
- **O3**: Recommend compatible templates beating category-only and random baselines on MRR/NDCG@3.
- **O4**: Generate schema-valid JSON (≥ 95% after bounded repair) with zero fabricated critical facts (prices, phones, hours).
- **O5**: Enforce strict multi-tenant isolation (`404` cross-tenant) and publish only owner-approved immutable snapshots.
- **O6**: Demonstrate a live deployment with two independent tenants and reproducible evaluation scripts.
