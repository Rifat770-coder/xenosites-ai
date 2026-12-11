from functools import lru_cache
import jwt
from jwt import PyJWKClient
from fastapi import Depends, Header
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.errors import AppError
from app.models import Business, User, Website


@lru_cache(maxsize=1)
def _jwks_client() -> PyJWKClient:
    return PyJWKClient(settings.supabase_jwks_url)


ALLOWED_JWKS_ALGS = {"RS256", "ES256"}


def decode_supabase_jwt(token: str) -> dict:
    try:
        header = jwt.get_unverified_header(token)
        alg = str(header.get("alg") or "")
        if alg == "HS256" and settings.supabase_jwt_secret and settings.app_env != "production":
            key = settings.supabase_jwt_secret
            allowed_algs = ["HS256"]
        elif alg in ALLOWED_JWKS_ALGS:
            key = _jwks_client().get_signing_key_from_jwt(token).key
            allowed_algs = [alg]
        else:
            raise AppError(401, "INVALID_TOKEN", "Unsupported JWT signing algorithm.")

        return jwt.decode(
            token,
            key,
            algorithms=allowed_algs,
            audience=settings.supabase_jwt_audience,
            issuer=settings.supabase_jwt_issuer,
            options={"require": ["exp", "sub", "aud", "iss"]},
        )
    except jwt.PyJWTError as exc:
        raise AppError(401, "INVALID_TOKEN", "Authentication token is invalid or expired.") from exc


def current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise AppError(401, "UNAUTHENTICATED", "Bearer token is required.")
    token = authorization.split(" ", 1)[1].strip()
    claims = decode_supabase_jwt(token)
    sub = str(claims["sub"])
    email = str(claims.get("email") or f"{sub}@users.xenosites.local")

    user = db.get(User, sub)
    if not user:
        # Role is ALWAYS server-assigned as "owner"; client JWT claims cannot elevate role (FR-02)
        user = User(id=sub, email=email, role="owner")
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def require_admin(user: User = Depends(current_user)) -> User:
    if user.role != "admin":
        raise AppError(403, "FORBIDDEN", "Administrator privileges required.")
    return user


def get_owned_business(business_id: str, user: User, db: Session) -> Business:
    business = (
        db.query(Business)
        .filter(Business.id == business_id, Business.owner_id == user.id)
        .first()
    )
    if not business:
        # Cross-tenant access always returns 404 to prevent existence leakage (SRS 6.4)
        raise AppError(404, "NOT_FOUND", "Business not found.")
    return business


def get_owned_website(website_id: str, user: User, db: Session) -> tuple[Website, Business]:
    row = (
        db.query(Website, Business)
        .join(Business, Website.business_id == Business.id)
        .filter(Website.id == website_id, Business.owner_id == user.id)
        .first()
    )
    if not row:
        raise AppError(404, "NOT_FOUND", "Website not found.")
    return row[0], row[1]
