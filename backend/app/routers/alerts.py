from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Alert, User, AuditLog
from ..schemas import AlertCreate, AlertOut, AlertStatusUpdate
from ..auth import get_current_user, require_official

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


def _next_ref(db: Session) -> str:
    last = db.query(Alert).order_by(Alert.id.desc()).first()
    n = 1001 if not last else 1000 + last.id + 1
    # ensure uniqueness
    ref = f"TA-{n}"
    while db.query(Alert).filter(Alert.ref == ref).first():
        n += 1
        ref = f"TA-{n}"
    return ref


def _visible_for(user: User):
    if user.role == "citizen":
        return None  # handled separately
    return DEPT_TYPES.get(user.department, set())


@router.post("", response_model=AlertOut)
def create_alert(payload: AlertCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # basic duplicate guard: same user, same type/location, still New
    existing = (
        db.query(Alert)
        .filter(
            Alert.user_id == user.id,
            Alert.type == payload.type,
            Alert.location == payload.location,
            Alert.status == "New",
        )
        .first()
    )
    if existing:
        return existing

    alert = Alert(
        ref=_next_ref(db),
        type=payload.type.strip(),
        location=payload.location.strip(),
        status="New",
        note=payload.note.strip(),
        reporter_name=user.name,
        reporter_phone=user.phone,
        user_id=user.id,
    )
    db.add(alert)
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
        alert.dispatched_at = datetime.utcnow()
        if alert.created_at:
            alert.wait_seconds = int((alert.dispatched_at - alert.created_at).total_seconds())
        action = f"dispatched {alert.ref}"
    elif new_status == "Resolved":
        if alert.status != "Dispatched":
            raise HTTPException(status_code=400, detail="Only dispatched alerts can be resolved")
        alert.status = "Resolved"
        alert.resolved_at = datetime.utcnow()
        action = f"resolved {alert.ref}"
    elif new_status == "Cancelled":
        # citizens can cancel their own via separate logic; officials can also cancel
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
    if alert.status != "New":
        raise HTTPException(status_code=400, detail="Only new alerts can be cancelled")
    alert.status = "Cancelled"
    db.commit()
    db.refresh(alert)
    return alert
