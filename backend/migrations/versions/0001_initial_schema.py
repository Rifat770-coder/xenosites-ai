"""Initial XenoSites AI v1.1 schema with approved-version trigger and deny-all RLS.

Revision ID: 0001_initial
Revises:
Create Date: 2026-12-09
"""

from alembic import op
from app.database import Base
import app.models  # noqa: F401

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None

APP_TABLES = [
    "users",
    "businesses",
    "templates",
    "websites",
    "website_versions",
    "generation_jobs",
    "ai_generation_logs",
    "subscriptions",
    "payments",
    "usage_events",
    "media_assets",
    "enquiries",
    "preview_links",
    "rate_limit_buckets",
]


def upgrade() -> None:
    bind = op.get_bind()
    Base.metadata.create_all(bind=bind)

    if bind.dialect.name == "postgresql":
        # Trigger: published_version_id MUST reference an APPROVED version of the SAME website (SRS 6.1)
        op.execute(
            """
            CREATE OR REPLACE FUNCTION check_published_version_integrity()
            RETURNS TRIGGER AS $$
            DECLARE
                v_website_id VARCHAR(64);
                v_status VARCHAR(16);
            BEGIN
                IF NEW.published_version_id IS NULL THEN
                    RETURN NEW;
                END IF;
                SELECT website_id, status INTO v_website_id, v_status
                FROM website_versions
                WHERE id = NEW.published_version_id;

                IF v_website_id IS NULL OR v_website_id <> NEW.id THEN
                    RAISE EXCEPTION 'published_version_id must belong to the same website';
                END IF;
                IF v_status <> 'approved' THEN
                    RAISE EXCEPTION 'published_version_id must reference an approved version';
                END IF;
                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;

            DROP TRIGGER IF EXISTS trg_check_published_version ON websites;
            CREATE TRIGGER trg_check_published_version
            BEFORE INSERT OR UPDATE OF published_version_id ON websites
            FOR EACH ROW EXECUTE FUNCTION check_published_version_integrity();
            """
        )

        # Defense in depth: enable deny-all RLS on every app table (SRS Section 5 / M1)
        for table in APP_TABLES:
            op.execute(f'ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY;')


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute("DROP TRIGGER IF EXISTS trg_check_published_version ON websites;")
        op.execute("DROP FUNCTION IF EXISTS check_published_version_integrity();")
    Base.metadata.drop_all(bind=bind)
