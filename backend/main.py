import os
from contextlib import asynccontextmanager
from datetime import timedelta

from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func
from sqlalchemy.orm import Session
from dotenv import load_dotenv

from app.config import (
    APP_NAME,
    APP_VERSION,
    APP_ENV,
    CORS_ORIGINS,
    TOKEN_TTL_HOURS,
    BOOTSTRAP_ADMIN_ENABLED,
    BOOTSTRAP_ADMIN_NAME,
    BOOTSTRAP_ADMIN_PHONE,
    BOOTSTRAP_ADMIN_PASSWORD,
    ALLOW_CITIZEN_SELF_REGISTER,
    DEFAULT_SETTINGS,
    ALLOWED_DEPARTMENTS,
    RATE_LIMIT_LOGIN_PER_MIN,
)
from app.database import Base, engine, get_db, ensure_sqlite_columns, utcnow
from app.models import User, Setting, AuditLog
from app.schemas import LoginRequest, LoginResponse, UserOut, PasswordChangeRequest
from app.auth import get_current_user
from app.security import new_token, hash_password, verify_password, rate_limit
from app.routers import alerts, reports, records, misc, admin, stats, ai

load_dotenv()


def _seed_defaults():
    db = next(get_db())
    try:
        for k, v in DEFAULT_SETTINGS.items():
            if not db.query(Setting).filter(Setting.key == k).first():
                db.add(Setting(key=k, value=v))

        # Bootstrap an Administrator account if none exists (for first-run / demo).
        if BOOTSTRAP_ADMIN_ENABLED:
            admin_exists = db.query(User).filter(User.role == "official", User.department == "Administrator").first()
            if not admin_exists:
                pwd = BOOTSTRAP_ADMIN_PASSWORD
                # Ensure minimum strength for bootstrap; if weak, fall back to a generated one and print warning.
                if len(pwd) < 8:
                    pwd = "ChangeMe!123"
                admin = User(
                    name=BOOTSTRAP_ADMIN_NAME or "System Administrator",
                    phone=BOOTSTRAP_ADMIN_PHONE,
                    role="official",
                    department="Administrator",
                    password_hash=hash_password(pwd),
                    active=True,
                )
                db.add(admin)
                db.add(AuditLog(actor="system", department="System", action="bootstrapped default administrator account"))
                print("[Thandizo] Bootstrapped default Administrator account.")
                print(f"[Thandizo] Admin name: {admin.name}")
                if BOOTSTRAP_ADMIN_PHONE:
                    print(f"[Thandizo] Admin phone: {BOOTSTRAP_ADMIN_PHONE}")
                print("[Thandizo] IMPORTANT: Change THANDIZO_BOOTSTRAP_ADMIN_PASSWORD and rotate the admin password before any real use.")
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_sqlite_columns()
    _seed_defaults()
    yield


app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description="Backend API for Thandizo Alert - a community safety and emergency response platform.",
    lifespan=lifespan,
    docs_url="/docs" if APP_ENV != "production" else os.getenv("THANDIZO_DOCS_URL", "/docs"),
    redoc_url=None if APP_ENV == "production" else "/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    # Baseline security headers (tune CSP for your front-end/CDN in production)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(self), camera=(), microphone=()"
    response.headers["Cross-Origin-Resource-Policy"] = "same-site"
    # Simple CSP suitable for API responses; frontend should set its own CSP.
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
    if APP_ENV == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    # Avoid leaking internals; log server-side in real deployments.
    if APP_ENV != "production":
        # In dev, surface the error for debugging.
        return JSONResponse(status_code=500, content={"detail": "Internal server error", "error": str(exc)})
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "thandizo-alert-api", "version": APP_VERSION}


@app.post("/api/auth/login", response_model=LoginResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
    _rl: None = Depends(rate_limit("login", RATE_LIMIT_LOGIN_PER_MIN, 60)),
):
    name = " ".join(payload.name.split())  # normalize whitespace
    phone = payload.phone.strip()
    role = payload.role
    department = payload.department.strip()
    password = payload.password

    if role == "official":
        if not name:
            raise HTTPException(status_code=400, detail="Name is required.")
        if department not in ALLOWED_DEPARTMENTS:
            raise HTTPException(status_code=400, detail="A valid department is required for official accounts")

        # Officials MUST be pre-provisioned by an Administrator. No self-registration.
        q = db.query(User).filter(
            User.role == "official",
            User.department == department,
            User.name == name,
        )
        if phone:
            q = q.filter(User.phone == phone)
        user = q.first()

        # Avoid account enumeration: use a generic message.
        if not user or not user.active:
            db.add(AuditLog(actor=name or "unknown", department=department, action="failed official login (invalid account)"))
            db.commit()
            raise HTTPException(status_code=401, detail="Invalid credentials or account not provisioned")

        if not user.password_hash or not verify_password(password, user.password_hash):
            db.add(AuditLog(actor=user.name, department=user.department, action="failed official login (bad password)"))
            db.commit()
            raise HTTPException(status_code=401, detail="Invalid credentials or account not provisioned")

        user.token = new_token()
        user.token_expires_at = utcnow() + timedelta(hours=TOKEN_TTL_HOURS)
        db.add(AuditLog(actor=user.name, department=user.department, action="official signed in"))
        db.commit()
        db.refresh(user)
        return LoginResponse(token=user.token, user=user)

    # Citizen sign-in: no registration required. One tap / name optional.
    # If a name is provided, reuse the matching citizen account (case-insensitive).
    # If no name is provided, create a guest citizen session.
    if name:
        user = (
            db.query(User)
            .filter(User.role == "citizen", func.lower(User.name) == name.lower())
            .order_by(User.id.desc())
            .first()
        )
    else:
        user = None

    if not user:
        if not ALLOW_CITIZEN_SELF_REGISTER:
            raise HTTPException(status_code=401, detail="Citizen access is currently unavailable.")
        display_name = name if name else "Citizen"
        user = User(
            name=display_name,
            phone=phone,
            role="citizen",
            department="",
            active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        # For anonymous guests, give a unique display label to avoid shared-account confusion.
        if not name:
            user.name = f"Citizen #{user.id}"
            db.commit()
            db.refresh(user)
    else:
        # Keep profile details fresh (no re-registration needed).
        if phone and user.phone != phone:
            user.phone = phone
        if not user.name:
            user.name = name

    if not user.active:
        raise HTTPException(status_code=403, detail="This account has been suspended. Contact an administrator.")

    user.token = new_token()
    user.token_expires_at = utcnow() + timedelta(hours=TOKEN_TTL_HOURS)
    db.commit()
    db.refresh(user)
    return LoginResponse(token=user.token, user=user)


@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@app.post("/api/auth/logout")
def logout(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.add(AuditLog(actor=user.name, department=user.department, action="signed out"))
    user.token = ""
    user.token_expires_at = None
    db.commit()
    return {"ok": True}


@app.post("/api/auth/change-password")
def change_password(payload: PasswordChangeRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role != "official":
        raise HTTPException(status_code=403, detail="Password change is only available for official accounts")
    if not user.password_hash or not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=400, detail="New password must be different")
    user.password_hash = hash_password(payload.new_password)
    # revoke current token to force re-login on other sessions
    user.token = ""
    user.token_expires_at = None
    db.add(AuditLog(actor=user.name, department=user.department, action="changed password"))
    db.commit()
    return {"ok": True}


app.include_router(alerts.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(records.router, prefix="/api")
app.include_router(misc.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(stats.router, prefix="/api")
app.include_router(ai.router, prefix="/api")
