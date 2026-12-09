# XenoSites AI — Rehearsable Capstone Demo Script (SRS Section 15.2)

1. **Landing Page (`/`)**: Show product value proposition, 15 templates across 5 categories, TEST MODE pricing banner, and open the two live sample sites (`/s/harbor-hearth` and `/s/aura-salon-dhaka`).
2. **Sign In (`/login`)**: Click **Owner 1 (Elena · Pro)** → open `/dashboard`. Point out KPIs, Published vs Draft sites, and Unread Enquiries.
3. **Custom AI Provider (`/dashboard` → AI provider tab)**: Show how any OpenAI-compatible API (OpenRouter, Groq, DeepSeek, Ollama) or Gemini key can be saved server-side and tested live.
4. **New Website Wizard (`/wizard/new`)**:
   - Enter a restaurant brief + 5 menu items + confirm rights → **Save and analyse**.
   - Show **AI-01 Classification** confidence & alternatives (and demonstrate abstention/manual override with a vague brief if asked).
   - Show **AI-02 Recommendation** top 3 templates with `similarity` scores & rationale → click **Generate**.
5. **Editor & Quality Inspector (`/editor/site-harbor`)**:
   - Switch between **Desktop** and **Mobile (375px)** preview.
   - Show the seeded **Blocking** phone mismatch (`(207) 555-0199` vs intake `(207) 555-0148`) locking the **Approve** button.
   - Click **Restore intake value** → show blocking count drop to `0`, Approve button unlock, and immutable revision history + **Upload Media** (`FR-04`) + **Rollback** (`FR-13`).
6. **TEST MODE Checkout & Publish (`/publish/[id]`)**:
   - Point out **TEST MODE: no real payment** banner, activate plan server-side, verify readiness checklist, publish to `/s/[slug]`.
7. **Public Site & Enquiry (`/s/harbor-hearth`)**:
   - Submit a visitor enquiry → return to `/dashboard` to show it appear in the Enquiries table.
8. **Multi-Tenant Isolation & Admin Role Guard**:
   - Sign in as **Owner 2 (Rafiq)** → attempt to open Owner 1's site (`/editor/site-harbor`) → show `404 Not Found` isolation.
   - Attempt `/admin` as Owner → show `403 Forbidden`. Sign in as **Platform Admin** (`admin@xenosites.ai`) → show platform metrics, template toggles, and moderation.
