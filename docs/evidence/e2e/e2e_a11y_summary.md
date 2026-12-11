# XenoSites AI — Playwright E2E & Accessibility (`axe-core`) Evidence

- **Generated At:** 2026-12-11T15:07:40.198Z
- **Accessibility Standard:** WCAG 2.0/2.1 Level A & AA (axe-core)
- **Templates Scanned:** 15/15 (Desktop 1280×800 + Mobile 375×812 overflow check)
- **Total Pages Scanned:** 21
- **Total Violations:** 0 (**Critical/Serious:** 0)

## Core E2E Flows
| Flow | Status | Notes |
| --- | --- | --- |
| Public Landing Page + Health APIs | PASSED | /api/v1/health=ok, /api/v1/ready=ready (15 templates), axe violations=0 (critical/serious=0) |
| Published Sample Sites SSR + JSON-LD | PASSED | Verified /s/harbor-hearth and /s/aura-salon-dhaka SSR rendering and LocalBusiness JSON-LD |
| Owner Auth, Dashboard, Wizard & 403 Admin Guard | PASSED | Owner signed in, accessed /dashboard & /wizard/new, and was blocked with 403 on /admin |
| Admin Auth & Platform Operations Console | PASSED | Admin signed in, viewed 15 templates and platform metrics on /admin |
| All 15 Templates Desktop + 375px Mobile Scan | PASSED | Scanned all 15 templates with axe-core (wcag2a, wcag2aa) and verified <=2px horizontal overflow at 375px |

## Accessibility Scan Summary (WCAG 2.0/2.1 A & AA)
| Target | URL | Viewport | Passes | Violations | Critical/Serious |
| --- | --- | --- | ---: | ---: | ---: |
| Landing Page | `/` | 1280x800 | 19 | 0 | 0 |
| Sample Site (harbor-hearth) | `/s/harbor-hearth` | 1280x800 | 23 | 0 | 0 |
| Sample Site (aura-salon-dhaka) | `/s/aura-salon-dhaka` | 1280x800 | 23 | 0 | 0 |
| Owner Dashboard | `/dashboard` | 1280x800 | 25 | 0 | 0 |
| Business Intake Wizard | `/wizard/new` | 1280x800 | 23 | 0 | 0 |
| Admin Console | `/admin` | 1280x800 | 21 | 0 | 0 |
| Template: Warm Menu (tpl-rest-warm) | `/templates/tpl-rest-warm` | 1280x800 | 23 | 0 | 0 |
| Template: Clean Bistro (tpl-rest-bistro) | `/templates/tpl-rest-bistro` | 1280x800 | 23 | 0 | 0 |
| Template: Street Food (tpl-rest-street) | `/templates/tpl-rest-street` | 1280x800 | 23 | 0 | 0 |
| Template: Calm Studio (tpl-salon-calm) | `/templates/tpl-salon-calm` | 1280x800 | 23 | 0 | 0 |
| Template: Atelier Beauty (tpl-salon-modern) | `/templates/tpl-salon-modern` | 1280x800 | 23 | 0 | 0 |
| Template: Classic Grooming (tpl-salon-barber) | `/templates/tpl-salon-barber` | 1280x800 | 23 | 0 | 0 |
| Template: Scholar Academy (tpl-edu-academy) | `/templates/tpl-edu-academy` | 1280x800 | 23 | 0 | 0 |
| Template: Personal Mentor (tpl-edu-mentor) | `/templates/tpl-edu-mentor` | 1280x800 | 23 | 0 | 0 |
| Template: Skill Studio (tpl-edu-skill) | `/templates/tpl-edu-skill` | 1280x800 | 23 | 0 | 0 |
| Template: Fresh Home (tpl-clean-spark) | `/templates/tpl-clean-spark` | 1280x800 | 23 | 0 | 0 |
| Template: Commercial Care (tpl-clean-pro) | `/templates/tpl-clean-pro` | 1280x800 | 23 | 0 | 0 |
| Template: Eco Shine (tpl-clean-eco) | `/templates/tpl-clean-eco` | 1280x800 | 23 | 0 | 0 |
| Template: Studio Folio (tpl-photo-lens) | `/templates/tpl-photo-lens` | 1280x800 | 23 | 0 | 0 |
| Template: Storyteller Frames (tpl-photo-warm) | `/templates/tpl-photo-warm` | 1280x800 | 23 | 0 | 0 |
| Template: Commercial Lens (tpl-photo-commercial) | `/templates/tpl-photo-commercial` | 1280x800 | 23 | 0 | 0 |
