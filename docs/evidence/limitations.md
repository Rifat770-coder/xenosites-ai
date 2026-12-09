# XenoSites AI — Documented Limitations & Known Constraints

1. **Local Environment Constraint (`B-01`)**: Python 3.11+ is not yet installed on the development workstation, so FastAPI `pytest`, Alembic PostgreSQL migrations, and `ai/train.py` evaluation runs have not yet executed locally (all code and CI workflows are committed and ready).
2. **Pending Human Evaluation Data (`H-04`..`H-07`)**: Classifier held-out metrics, multi-labeler recommender NDCG@3, blind human generation ratings, and the 5-participant usability study are intentionally marked `PENDING` rather than fabricated.
3. **Local Persistence Fallback**: Until Supabase (`H-01`) is connected, the Next.js full-stack app persists state in `frontend/data/db.json` for local demos; production multi-instance deployment requires the PostgreSQL backend (`backend/`).
4. **Menu Photo/PDF OCR (`FR-05`, P1)**: Not yet implemented; owners use structured category intake forms (P0).
5. **Commercial P2 Exclusions**: Real payment processing, custom domains/wildcard DNS, drag-and-drop layout editing, and advanced analytics are out of scope by SRS design.
