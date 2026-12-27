import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from dotenv import load_dotenv

from app.database import Base, engine, get_db
from app.models import User, Setting
from app.schemas import LoginRequest, LoginResponse, UserOut
from app.auth import new_token, get_current_user
from app.routers import alerts, reports, records, misc, admin, stats

load_dotenv()

ALLOWED_DEPARTMENTS = {
    "Police",
    "Security",
    "Hospital",
    "Fire and rescue",
    "Taxi driver",
    "Mechanic",
    "District admin",
    "Administrator",
}

DEFAULT_SETTINGS = {
    "Community alerts": "1",
    "USSD service": "1",
    "Photo search": "0",
}


def seed_defaults():
    db = next(get_db())
    try:
        for k, v in DEFAULT_SETTINGS.items():
            if not db.query(Setting).filter(Setting.key == k).first():
                db.add(Setting(key=k, value=v))
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_defaults()
    yield


app = FastAPI(
    title="Thandizo Alert API",
    version="1.0.0",
    description="Backend API for Thandizo Alert - a community safety and emergency response platform.",
    lifespan=lifespan,
)

origins = [o.strip() for o in os.getenv("THANDIZO_CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "thandizo-alert-api"}


@app.post("/api/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    name = payload.name.strip()
    phone = payload.phone.strip()
    role = payload.role
    department = payload.department.strip()

    if role == "official":
        if department not in ALLOWED_DEPARTMENTS:
            raise HTTPException(status_code=400, detail="A valid department is required for official accounts")
    else:
        department = ""

    # Find existing user by name+phone+role+department (demo-friendly). In production, use verified phone + OTP/PIN.
    q = db.query(User).filter(User.name == name, User.role == ("citizen" if role == "citizen" else "official"))
    if phone:
        q = q.filter(User.phone == phone)
    if role == "official":
        q = q.filter(User.department == department)
    user = q.first()

    if not user:
        user = User(
            name=name,
            phone=phone,
            role="citizen" if role == "citizen" else "official",
            department=department,
            active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    if not user.active:
        raise HTTPException(status_code=403, detail="This account has been suspended. Contact an administrator.")

    user.token = new_token()
    db.commit()
    db.refresh(user)
    return LoginResponse(token=user.token, user=user)


@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@app.post("/api/auth/logout")
def logout(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    user.token = ""
    db.commit()
    return {"ok": True}


app.include_router(alerts.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(records.router, prefix="/api")
app.include_router(misc.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(stats.router, prefix="/api")
