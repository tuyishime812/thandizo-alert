import hashlib
import hmac
import os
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


# Optional: comma-separated IPs to ignore as "client" (e.g. your VPS/proxy IP).
# Set THANDIZO_BLOCKED_IPS=YOUR_VPS_IP to ensure the real phone/client IP is used.
_BLOCKED_CLIENT_IPS = {v.strip() for v in os.getenv("THANDIZO_BLOCKED_IPS", "").split(",") if v.strip()}
_TRUST_PROXY_HEADERS = os.getenv("THANDIZO_TRUST_PROXY_HEADERS", "1").strip().lower() in {"1", "true", "yes", "on"}


def _client_ip(request: Request) -> str:
    """Resolve the real client IP (phone/user), not the VPS/proxy IP."""
    ip = ""
    if _TRUST_PROXY_HEADERS:
        # Prefer standard proxy headers set by real reverse proxies.
        # X-Forwarded-For: <client>, <proxy1>, <proxy2>  -> first is the real client (phone).
        xff = request.headers.get("x-forwarded-for")
        if xff:
            parts = [p.strip() for p in xff.split(",") if p.strip()]
            # pick the first non-blocked IP (the real phone/client)
            for p in parts:
                if p not in _BLOCKED_CLIENT_IPS:
                    ip = p
                    break
            if not ip and parts:
                ip = parts[0]
        if not ip:
            real_ip = (request.headers.get("x-real-ip") or "").strip()
            if real_ip:
                ip = real_ip
        if not ip:
            cf_ip = (request.headers.get("cf-connecting-ip") or "").strip()
            if cf_ip:
                ip = cf_ip

    if not ip:
        ip = request.client.host if request.client else "unknown"
    ip = (ip or "unknown")[:64]

    # Never treat blocked VPS/proxy IP as the end-user identity.
    if ip in _BLOCKED_CLIENT_IPS:
        # Fall back to the first XFF entry that isn't blocked, else mark as unknown.
        xff = request.headers.get("x-forwarded-for") or ""
        for p in [x.strip() for x in xff.split(",") if x.strip()]:
            if p not in _BLOCKED_CLIENT_IPS:
                return p[:64]
        return "unknown"
    return ip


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
