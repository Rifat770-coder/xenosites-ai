from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.errors import AppError
from app.models import RateLimitBucket


def enforce_rate_limit(db: Session, key: str, max_requests: int, window_seconds: int) -> None:
    """Postgres-backed rate limiter safe across multiple workers (SRS NFR-01)."""
    now = datetime.now(timezone.utc)
    bucket = db.get(RateLimitBucket, key)
    if bucket is None or bucket.reset_at < now:
        if bucket is None:
            bucket = RateLimitBucket(
                key=key,
                count=1,
                reset_at=now + timedelta(seconds=window_seconds),
            )
            db.add(bucket)
        else:
            bucket.count = 1
            bucket.reset_at = now + timedelta(seconds=window_seconds)
        db.commit()
        return

    if bucket.count >= max_requests:
        raise AppError(429, "RATE_LIMITED", "Rate limit exceeded. Please try again shortly.")

    bucket.count += 1
    db.commit()
