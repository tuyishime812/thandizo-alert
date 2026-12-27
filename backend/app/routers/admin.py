from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Setting, AuditLog
from ..schemas import UserOut, UserCreate, SettingOut, SettingUpdate
from ..auth import get_current_user, require_official

router = APIRouter(prefix="/admin", tags=["admin"])


def _admin_only(user: User = Depends(require_official)) -> User:
    if user.department != "Administrator":
        raise HTTPException(status_code=403, detail="Administrator access required")
    return user


@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db), user: User = Depends(_admin_only)):
    return db.query(User).filter(User.role == "official").order_by(User.created_at.desc()).all()


@router.post("/users", response_model=UserOut)
def create_user(payload: UserCreate, db: Session = Depends(get_db), user: User = Depends(_admin_only)):
    # create an official user record (they will log in with name+phone; token issued at login)
    u = User(name=payload.name.strip(), phone=payload.phone.strip(), role="official", department=payload.department.strip(), active=True)
    db.add(u)
    db.add(AuditLog(actor=user.name, department=user.department, action=f"added user {u.name} ({u.department})"))
    db.commit()
    db.refresh(u)
    return u


@router.post("/users/{user_id}/toggle", response_model=UserOut)
def toggle_user(user_id: int, db: Session = Depends(get_db), user: User = Depends(_admin_only)):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == user.id:
        raise HTTPException(status_code=400, detail="You cannot suspend your own account")
    target.active = not target.active
    # invalidate token when suspended
    if not target.active:
        target.token = ""
    db.add(AuditLog(actor=user.name, department=user.department, action=f"{'restored' if target.active else 'suspended'} user {target.name}"))
    db.commit()
    db.refresh(target)
    return target


@router.get("/settings", response_model=list[SettingOut])
def get_settings(db: Session = Depends(get_db), user: User = Depends(_admin_only)):
    return db.query(Setting).order_by(Setting.key).all()


@router.put("/settings/{key}", response_model=SettingOut)
def update_setting(key: str, payload: SettingUpdate, db: Session = Depends(get_db), user: User = Depends(_admin_only)):
    setting = db.query(Setting).filter(Setting.key == key).first()
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    setting.value = "1" if payload.value in ("1", "true", "True", "on") else "0"
    db.add(AuditLog(actor=user.name, department=user.department, action=f"set {key} to {'On' if setting.value == '1' else 'Off'}"))
    db.commit()
    db.refresh(setting)
    return setting


@router.get("/audit")
def list_audit(db: Session = Depends(get_db), user: User = Depends(_admin_only)):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(100).all()
    return [
        {
            "id": l.id,
            "actor": l.actor,
            "department": l.department,
            "action": l.action,
            "created_at": l.created_at,
        }
        for l in logs
    ]
