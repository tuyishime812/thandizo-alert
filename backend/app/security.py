import hashlib
import hmac
import secrets
import time
from collections import defaultdict, deque
from dataclasses import dataclass

from fastapi import HTTPException, Request, status

from .config import SECRET_KEY


# --- Password hashing (stdlib PBKDF2; no external deps) ---

def hash_password(password: str) -> str:
    if not password or len(password) < 8:
        raise ValueError("Password must be at least 8 characters")
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 200_000)
    return "pbkdf2_sha256$200000$" + salt.hex() + "$" + dk.hex()


def verify_password(password: str, stored: str) -> bool:
    if not stored or not password:
        return False
    try:
        scheme, iterations_s, salt_hex, hash_hex = stored.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        iterations = int(iterations_s)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
    except Exception:
        return False
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return hmac.compare_digest(dk, expected)


def new_token() -> str:
    # High-entropy bearer token; SECRET_KEY is used to add server-side binding.
    raw = secrets.token_urlsafe(32)
    sig = hmac.new(SECRET_KEY.encode("utf-8"), raw.encode("utf-8"), hashlib.sha256).hexdigest()[:16]
    return f"{raw}.{sig}"


# --- Simple in-memory rate limiter (per IP + route bucket) ---
# NOTE: Suitable for single-process demo. Use Redis/WAF for production.

@dataclass
class _Bucket:
    events: deque


_buckets: dict[str, _Bucket] = defaultdict(lambda: _Bucket(deque()))
_MAX_BUCKETS = 10000


def _client_ip(request: Request) -> str:
    # Trust X-Forwarded-For only when behind a known proxy in production; for demo use direct client.
    xff = request.headers.get("x-forwarded-for")
    if xff:
        # take first hop
        return xff.split(",")[0].strip()[:64] or "unknown"
    client = request.client.host if request.client else "unknown"
    return (client or "unknown")[:64]


def rate_limit(bucket: str, limit: int, window_seconds: int = 60):
    async def _dep(request: Request):
        now = time.time()
        ip = _client_ip(request)
        key = f"{bucket}:{ip}"
        b = _buckets.get(key)
        if b is None:
            # simple cap to avoid unbounded growth
            if len(_buckets) > _MAX_BUCKETS:
                _buckets.clear()
            b = _Bucket(deque())
            _buckets[key] = b
        q = b.events
        cutoff = now - window_seconds
        while q and q[0] < cutoff:
            q.popleft()
        if len(q) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait and try again.",
            )
        q.append(now)

    return _dep
