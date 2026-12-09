# XenoSites AI — Fact-Grounded AI Website Builder (v1.1)

XenoSites AI is a multi-tenant Website-as-a-Service (WaaS) platform built according to `docs/XenoSites AI - Project Blueprint and SRS v1.1.docx` and the `XenoSites AI Design System`.

## Live Deployment
- **Frontend (Vercel):** https://xenosites-ai.vercel.app/
- **Backend API Docs (Render):** https://xenosites-ai.onrender.com/docs
- **Backend Health Check:** https://xenosites-ai.onrender.com/health

## Features Implemented
- **Public Landing Page (`/`)**: Product overview, 5-category / 15-template showcase, TEST MODE pricing tiers (Basic \$9, Professional \$29, Premium \$49), and links to 2 live sample sites (`/s/harbor-hearth`, `/s/aura-salon-dhaka`).
- **Multi-Tenant Auth (`/login`, `/signup`)**: Server-signed HTTP-only session cookies with server-assigned roles (`owner` / `admin`), cross-tenant 404 isolation, and seeded demo accounts:
  - Owner 1 (Pro): `elena@harborhearth.co` / `password123`
  - Owner 2 (Basic): `rafiq@dhakaclean.bd` / `password123`
  - Admin: `admin@xenosites.ai` / `admin123`
- **Owner Dashboard (`/dashboard`)**: KPI summary, site status filters, search, template catalog (15 variants across Restaurant, Salon, Education, Cleaning, Photography), TEST MODE plan upgrades, and Visitor Enquiries inbox.
- **5-Step Website Creation Flow**:
  1. **Business Intake (`/wizard/new`)**: Category-specific structured forms enforcing SRS Section 4.3 required-to-publish facts, English/Bangla language, style preference, and rights confirmation.
  2. **AI-01 Classification (`/api/v1/ai/classify`)**: Weighted TF-IDF classifier across 5 classes + `other`, calibrated confidence score, alternatives, and abstention below `0.62` forcing manual confirmation.
  3. **AI-02 Template Recommendation (`/api/v1/ai/recommend`)**: Eligibility filtering + cosine similarity + style-tag ranking returning top 3 templates labeled with `similarity` scores and matched attributes.
  4. **AI-03 Generation & AI-04 Quality Inspector (`/editor/[id]`)**: Persisted generation jobs (`Idempotency-Key`), optional Gemini API integration (`GEMINI_API_KEY`) with prompt-injection data wrapping, deterministic Quality Inspector separating **Blocking** vs **Advisory** issues, one-click **Restore intake value**, immutable draft revisions (`expectedRevision` conflict check), and Desktop / 375px Mobile preview.
  5. **TEST MODE Billing & Atomic Publish (`/publish/[id]`)**: Server-side test checkout (`pending` → `active`) with `eventId` deduplication, publish readiness checklist, custom slug, and atomic publish/unpublish.
- **Public Site Renderer (`/s/[slug]`)**: Allowlisted section components, escaped output, URL scheme allowlist, LocalBusiness JSON-LD, and rate-limited Visitor Enquiry form with honeypot protection.
- **Admin Console (`/admin`)**: Role-guarded (`403` for non-admins) platform operations dashboard, template activation toggles, and tenant site moderation.

## Run Locally
```bash
cd frontend
pnpm install
pnpm dev
```
Then open `http://localhost:3000`.

## Run Verification
```bash
cd frontend
pnpm typecheck
pnpm test
pnpm build
```
