from datetime import datetime, timezone
from fastapi import Depends, FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.auth import current_user, get_owned_business, get_owned_website, require_admin
from app.config import settings
from app.database import get_db
from app.errors import AppError, RequestIdLoggingMiddleware, register_error_handlers
from app.models import Business, GenerationJob, MediaAsset, User, Website
from app.rate_limit import enforce_rate_limit
from app.services.media import validate_and_reencode_image

app = FastAPI(
    title="XenoSites AI Backend API",
    version="1.1.0",
    docs_url="/docs",
    openapi_url="/openapi.json",
)

app.add_middleware(RequestIdLoggingMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key", "X-Request-Id"],
)
register_error_handlers(app)


class BusinessCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str = Field(min_length=10)
    language: str = Field(default="en", pattern="^(en|bn)$")
    intake_json: dict
    contact_json: dict = Field(default_factory=dict)


class WebsiteCreate(BaseModel):
    business_id: str
    template_id: str
    slug: str = Field(min_length=3, max_length=80)
    locale: str = Field(default="en", pattern="^(en|bn)$")


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "xenosites-ai-backend", "version": "1.1.0"}


@app.get("/ready")
def ready(db: Session = Depends(get_db)) -> dict:
    db.execute(text("SELECT 1"))
    return {"status": "ready", "database": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}


@app.post("/api/v1/businesses", status_code=201)
def create_business(
    payload: BusinessCreate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> dict:
    biz = Business(
        owner_id=user.id,
        name=payload.name,
        description=payload.description,
        language=payload.language,
        intake_json=payload.intake_json,
        intake_schema_version="1.1",
        contact_json=payload.contact_json,
    )
    db.add(biz)
    db.commit()
    db.refresh(biz)
    return {"id": biz.id, "name": biz.name, "owner_id": biz.owner_id}


@app.post("/api/v1/websites", status_code=201)
def create_website(
    payload: WebsiteCreate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> dict:
    biz = get_owned_business(payload.business_id, user, db)
    if db.query(Website).filter(Website.slug == payload.slug).first():
        raise AppError(409, "SLUG_CONFLICT", "That website slug is already taken.")
    site = Website(
        business_id=biz.id,
        template_id=payload.template_id,
        slug=payload.slug,
        locale=payload.locale,
    )
    db.add(site)
    db.commit()
    db.refresh(site)
    return {"id": site.id, "slug": site.slug, "business_id": site.business_id}


@app.get("/api/v1/websites/{website_id}")
def get_website(
    website_id: str,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> dict:
    site, biz = get_owned_website(website_id, user, db)
    return {
        "id": site.id,
        "slug": site.slug,
        "business_name": biz.name,
        "is_published": site.is_published,
        "published_version_id": site.published_version_id,
    }


@app.post("/api/v1/media", status_code=201)
async def upload_media(
    business_id: str = Form(...),
    alt_text: str = Form(...),
    rights_confirmed: bool = Form(...),
    file: UploadFile = File(...),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> dict:
    enforce_rate_limit(db, f"media:{user.id}", max_requests=20, window_seconds=60)
    biz = get_owned_business(business_id, user, db)
    raw = await file.read()
    clean_bytes, mime_type = validate_and_reencode_image(raw, rights_confirmed, alt_text)
    asset = MediaAsset(
        business_id=biz.id,
        storage_key=f"private/{biz.id}/{file.filename}",
        mime_type=mime_type,
        size=len(clean_bytes),
        alt_text=alt_text.strip(),
        rights_confirmed=True,
        is_public=False,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return {"id": asset.id, "mime_type": asset.mime_type, "size": asset.size, "is_public": False}


@app.get("/api/v1/admin/analytics")
def admin_analytics(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    total_sites = db.query(Website).count()
    published_sites = db.query(Website).filter(Website.is_published.is_(True)).count()
    failed_jobs = (
        db.query(GenerationJob)
        .filter(GenerationJob.status.in_(["failed_validation", "failed_upstream"]))
        .count()
    )
    return {
        "total_sites": total_sites,
        "published_sites": published_sites,
        "generation_failures": failed_jobs,
    }
