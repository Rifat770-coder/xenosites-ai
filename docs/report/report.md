# XenoSites AI — Capstone Final Report (Skeleton)

> **Status**: Implementation complete; sections marked `PENDING` await real human datasets (`H-04`..`H-07`), Python evaluation runs (`B-01`), and live deployment URLs (`H-03`). No metric in this report is fabricated.

## 1. Problem, Objectives, and Scope
See [proposal.md](../proposal/proposal.md) and SRS Section 2 for the complete problem statement, stakeholder table, P0/P1/P2 boundary, and measurable objectives O1–O6.

## 2. System Architecture & Data Model

```mermaid
flowchart LR
  Owner["Owner / Admin Browser"] --> Next["Next.js App Router (Dashboard, Wizard, Editor)"]
  Visitor["Public Visitor"] --> Pub["Next.js /s/[slug] (SSR Snapshot)"]
  Next --> API["API Layer (/api/v1/*) — Auth & Tenant Guard"]
  Pub --> API
  API --> DB["PostgreSQL / Persistent Store (Immutable Versions, Jobs, Logs)"]
  API --> AI["AI Pipeline (Classify -> Recommend -> Generate -> Inspect)"]
  API --> Bill["TEST MODE Billing (Server-Derived Entitlements)"]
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

### Key Architectural Decisions
- **Immutable Version Lifecycle**: `draft` → `validated` → `approved`; `websites.published_version_id` is a deferrable FK pointing to one `approved` version of the same website (enforced by PostgreSQL trigger in `0001_initial_schema.py`).
- **Single Authorization Authority**: Backend verifies JWTs, assigns roles server-side, and returns `404` on cross-tenant access to avoid existence leakage.
- **Allowlisted Rendering**: The model produces typed JSON data only, never HTML/JS. Links are restricted to `http:`, `https:`, `tel:`, `mailto:`.

## 3. AI Methodology & Dataset Summary
- **AI-01 Classifier**: TF-IDF (word + char n-grams fit on train only) + Logistic Regression (`ai/train.py`), 6 classes (`restaurant`, `salon`, `education`, `cleaning`, `photography`, `other`), abstention threshold `0.62`, automatic assertion preventing synthetic rows in test.
- **AI-02 Recommender**: Eligibility filter + cosine similarity + style-tag weights across 15 templates (`3` variants per category).
- **AI-03 Generator**: Versioned prompt (`ai/prompts/generate_v1.1.txt`) wrapping user data inside `<UNTRUSTED_BUSINESS_DATA>`, supporting Custom OpenAI-compatible APIs, Gemini, and OpenAI.
- **AI-04 Inspector**: Deterministic blocking checks (phone/price/address/hours preservation, min category items, URL scheme allowlist, alt text) + advisory copy reviewer.

## 4. Measured Evaluation vs Baselines
- **Classification (AI-01)**: `PENDING` — awaiting ≥100 non-synthetic test rows (`H-04`) and `make eval` run (`B-01`).
- **Recommendation (AI-02)**: `PENDING` — awaiting ≥30 multi-labeler briefs (`H-05`).
- **Generation (AI-03)**: `PENDING` — awaiting live LLM provider evaluation run (`H-02`) and ≥20 blind human ratings (`H-06`).
- **Quality Inspector (AI-04)**: Unit tests verified 100% pass on phone mismatch, unsafe `javascript:` URL, and min-items checks (`frontend/src/lib/__tests__/core.test.ts`); seeded-defect script (`ai/evaluation/eval_inspector.py`) ready to run once Python is installed (`B-01`).
- **Usability Study (O1 / G8)**: `PENDING` — awaiting ≥5 participants × 3 briefs (`H-07`).

## 5. Limitations, Impact & Conclusion
See [limitations.md](../evidence/limitations.md) for documented failure modes, security boundaries, and roadmap separation (MVP vs P2 commercial features).
