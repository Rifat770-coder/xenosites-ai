# AI-01 Dataset Labeling Guidelines (XenoSites AI v1.1)

## Classes (6)
1. `restaurant`: Dine-in restaurants, bistros, cafes, bakeries, cloud kitchens, catering, street food.
2. `salon`: Hair salons, beauty parlors, barbershops, spas, skincare/nail/bridal studios.
3. `education`: Tutors, coaching centers, O/A-level & HSC/SSC batches, IELTS prep, skill workshops.
4. `cleaning`: Residential/commercial cleaning, sofa/carpet shampooing, sanitization, housekeeping.
5. `photography`: Wedding, holud, portrait, event, commercial/product photography & videography.
6. `other`: Out-of-scope industries (logistics, real estate, software agency, hardware repair, ambiguous/nonsense).

## Rules
- **No synthetic rows in TEST**: `test_non_synthetic_template.csv` MUST contain only hand-written or properly licensed/consented real business descriptions (`synthetic=false`).
- **Hard cases**: Include mixed businesses (e.g., cafe + bakery), very short briefs (<6 words), negations ("not a restaurant"), vague wording, and >=15% Bangla/Banglish rows (P1).
- **Required columns**: `id,text,label,source,license,label_rule,language,synthetic,seed_group,annotator`
