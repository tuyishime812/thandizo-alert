from datetime import datetime
import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db, utcnow
from ..models import Alert, User, AuditLog
from ..schemas import AlertCreate, AlertOut, AlertStatusUpdate
from ..auth import get_current_user, require_official
from ..security import rate_limit
from ..config import RATE_LIMIT_WRITE_PER_MIN

router = APIRouter(prefix="/alerts", tags=["alerts"])

DEPT_TYPES = {
    "Police": {"Police", "Security"},
    "Security": {"Security"},
    "Hospital": {"Ambulance"},
    "Fire and rescue": {"Fire"},
    "Taxi driver": {"Taxi"},
    "Mechanic": {"Breakdown"},
    "Administrator": {"Police", "Security", "Ambulance", "Fire", "Taxi", "Breakdown"},
    "District admin": {"Police", "Security", "Ambulance", "Fire", "Taxi", "Breakdown"},
}

ALLOWED_ALERT_TYPES = {"Police", "Security", "Ambulance", "Fire", "Taxi", "Breakdown"}


def _next_ref() -> str:
    # Collision-resistant enough for demo; DB unique constraint enforces correctness.
    return f"TA-{utcnow().strftime('%y%m%d')}-{secrets.token_hex(3).upper()}"


def _visible_for(user: User):
    if user.role == "citizen":
        return None
    return DEPT_TYPES.get(user.department, set())


@router.post("", response_model=AlertOut)
def create_alert(
    payload: AlertCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    _rl: None = Depends(rate_limit("alert_create", RATE_LIMIT_WRITE_PER_MIN, 60)),
):
    alert_type = payload.type.strip()
    location = payload.location.strip()
    if alert_type not in ALLOWED_ALERT_TYPES:
        raise HTTPException(status_code=400, detail="Invalid alert type")
    if not location:
        raise HTTPException(status_code=400, detail="Location is required")

    # basic duplicate guard: same user, same type/location, still New
    existing = (
        db.query(Alert)
        .filter(
            Alert.user_id == user.id,
            Alert.type == alert_type,
            Alert.location == location,
            Alert.status == "New",
        )
        .first()
    )
    if existing:
        return existing

    # ensure unique ref
    ref = _next_ref()
    while db.query(Alert).filter(Alert.ref == ref).first():
        ref = _next_ref()

    alert = Alert(
        ref=ref,
        type=alert_type,
        location=location,
        status="New",
        note=payload.note.strip(),
        reporter_name=user.name,
        reporter_phone=user.phone,
        user_id=user.id,
    )
    db.add(alert)
    db.add(AuditLog(actor=user.name, department=user.department or "Citizen", action=f"created alert {alert.ref} ({alert.type})"))
    db.commit()
    db.refresh(alert)
    return alert


@router.get("", response_model=list[AlertOut])
def list_alerts(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    q = db.query(Alert).order_by(Alert.created_at.desc())
    if user.role == "citizen":
        q = q.filter(Alert.user_id == user.id)
    else:
        allowed = _visible_for(user)
        if allowed is not None and len(allowed) > 0 and user.department not in ("Administrator", "District admin"):
            q = q.filter(Alert.type.in_(list(allowed)))
        # Administrator/District admin see all
    return q.limit(200).all()


@router.patch("/{alert_id}/status", response_model=AlertOut)
def update_status(
    alert_id: int,
    payload: AlertStatusUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_official),
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    allowed = DEPT_TYPES.get(user.department, set())
    if user.department not in ("Administrator",) and alert.type not in allowed:
        raise HTTPException(status_code=403, detail="Not allowed to manage this alert type")

    new_status = payload.status
    if new_status == "Dispatched":
        if alert.status != "New":
            raise HTTPException(status_code=400, detail="Only new alerts can be dispatched")
        alert.status = "Dispatched"
        alert.dispatched_at = utcnow()
        if alert.created_at:
            alert.wait_seconds = max(0, int((alert.dispatched_at - alert.created_at).total_seconds()))
        action = f"dispatched {alert.ref}"
    elif new_status == "Resolved":
        if alert.status != "Dispatched":
            raise HTTPException(status_code=400, detail="Only dispatched alerts can be resolved")
        alert.status = "Resolved"
        alert.resolved_at = utcnow()
        action = f"resolved {alert.ref}"
    elif new_status == "Cancelled":
        if alert.status != "New":
            raise HTTPException(status_code=400, detail="Only new alerts can be cancelled")
        alert.status = "Cancelled"
        action = f"cancelled {alert.ref}"
    else:
        raise HTTPException(status_code=400, detail="Invalid status")

    db.add(AuditLog(actor=user.name, department=user.department, action=action))
    db.commit()
    db.refresh(alert)
    return alert


@router.post("/{alert_id}/cancel", response_model=AlertOut)
def cancel_alert(alert_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    if user.role != "official" and alert.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only cancel your own alerts")
    # Officials should only cancel alerts in their scope (admin can cancel any)
    if user.role == "official":
        allowed = DEPT_TYPES.get(user.department, set())
        if user.department != "Administrator" and alert.type not in allowed:
            raise HTTPException(status_code=403, detail="Not allowed to manage this alert type")
    if alert.status != "New":
        raise HTTPException(status_code=400, detail="Only new alerts can be cancelled")
    alert.status = "Cancelled"
    db.add(AuditLog(actor=user.name, department=user.department or "Citizen", action=f"cancelled {alert.ref}"))
    db.commit()
    db.refresh(alert)
    return alert
