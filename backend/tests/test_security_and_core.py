from datetime import datetime, timedelta, timezone
import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.models import Template, User

TEST_SECRET = "unit-test-secret-key-at-least-32-bytes"
settings.supabase_jwt_secret = TEST_SECRET
settings.supabase_jwt_issuer = "https://test.supabase.co/auth/v1"
settings.supabase_jwt_audience = "authenticated"

engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def override_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_db
client = TestClient(app)


def make_jwt(sub: str, email: str, role_claim: str = "owner", expired: bool = False, aud: str = "authenticated") -> str:
    now = datetime.now(timezone.utc)
    exp = now - timedelta(minutes=5) if expired else now + timedelta(minutes=30)
    return jwt.encode(
        {
            "sub": sub,
            "email": email,
            "role": role_claim,  # Server must ignore client role claim
            "aud": aud,
            "iss": settings.supabase_jwt_issuer,
            "exp": int(exp.timestamp()),
        },
        TEST_SECRET,
        algorithm="HS256",
    )


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSession()
    db.add(
        Template(
            id="tpl-rest-warm",
            slug="warm-menu",
            category="restaurant",
            variant="Editorial",
            summary="Warm editorial menu",
        )
    )
    db.commit()
    db.close()


def test_health_and_ready():
    assert client.get("/health").status_code == 200
    assert client.get("/ready").status_code == 200


def test_jwt_validation_rejects_expired_and_wrong_audience():
    expired = make_jwt("u1", "a@test.com", expired=True)
    wrong_aud = make_jwt("u1", "a@test.com", aud="wrong")
    assert client.get("/api/v1/admin/analytics", headers={"Authorization": f"Bearer {expired}"}).status_code == 401
    assert client.get("/api/v1/admin/analytics", headers={"Authorization": f"Bearer {wrong_aud}"}).status_code == 401


def test_client_cannot_set_admin_role_and_non_admin_gets_403():
    spoofed = make_jwt("u-spoof", "spoof@test.com", role_claim="admin")
    res = client.get("/api/v1/admin/analytics", headers={"Authorization": f"Bearer {spoofed}"})
    assert res.status_code == 403


def test_cross_tenant_website_access_returns_404():
    owner_a = make_jwt("owner-a", "a@test.com")
    owner_b = make_jwt("owner-b", "b@test.com")

    biz = client.post(
        "/api/v1/businesses",
        headers={"Authorization": f"Bearer {owner_a}"},
        json={
            "name": "Owner A Bistro",
            "description": "Coastal dining restaurant in Portland",
            "language": "en",
            "intake_json": {},
        },
    ).json()

    site = client.post(
        "/api/v1/websites",
        headers={"Authorization": f"Bearer {owner_a}"},
        json={"business_id": biz["id"], "template_id": "tpl-rest-warm", "slug": "owner-a-bistro"},
    ).json()

    # Owner A succeeds
    assert client.get(f"/api/v1/websites/{site['id']}", headers={"Authorization": f"Bearer {owner_a}"}).status_code == 200
    # Owner B gets 404 (not 403, preventing existence leakage)
    assert client.get(f"/api/v1/websites/{site['id']}", headers={"Authorization": f"Bearer {owner_b}"}).status_code == 404


def test_svg_upload_is_rejected():
    owner_a = make_jwt("owner-a", "a@test.com")
    biz = client.post(
        "/api/v1/businesses",
        headers={"Authorization": f"Bearer {owner_a}"},
        json={
            "name": "Owner A Bistro",
            "description": "Coastal dining restaurant in Portland",
            "language": "en",
            "intake_json": {},
        },
    ).json()

    res = client.post(
        "/api/v1/media",
        headers={"Authorization": f"Bearer {owner_a}"},
        data={"business_id": biz["id"], "alt_text": "Logo", "rights_confirmed": "true"},
        files={"file": ("evil.svg", b"<svg onload=alert(1)></svg>", "image/svg+xml")},
    )
    assert res.status_code == 422


def test_server_assigned_admin_can_access_analytics():
    db = TestingSession()
    db.add(User(id="admin-1", email="admin@xenosites.ai", role="admin"))
    db.commit()
    db.close()

    admin_jwt = make_jwt("admin-1", "admin@xenosites.ai")
    res = client.get("/api/v1/admin/analytics", headers={"Authorization": f"Bearer {admin_jwt}"})
    assert res.status_code == 200
    assert "generation_failures" in res.json()
