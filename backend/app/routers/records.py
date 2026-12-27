from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from ..database import get_db
from ..models import Record, AuditLog, User
from ..schemas import RecordCreate, RecordOut
from ..auth import get_current_user

router = APIRouter(prefix="/records", tags=["records"])

ALLOWED_DEPTS = {"Police", "Administrator"}


def _require_records_access(user: User = Depends(get_current_user)) -> User:
    if user.role != "official" or user.department not in ALLOWED_DEPTS:
        raise HTTPException(status_code=403, detail="Records access is restricted to authorized police personnel")
    return user


@router.get("", response_model=list[RecordOut])
def search_records(
    q: str = Query(default="", max_length=120),
    db: Session = Depends(get_db),
    user: User = Depends(_require_records_access),
):
    query = (q or "").strip()
    db.add(AuditLog(actor=user.name, department=user.department, action=f'searched records "{query[:80]}"'))
    db.commit()
    if not query:
        return []
    like = f"%{query.lower()}%"
    results = (
        db.query(Record)
        .filter(or_(Record.full_name.ilike(like), Record.case_number.ilike(like)))
        .order_by(Record.created_at.desc())
        .limit(50)
        .all()
    )
    return results


@router.post("", response_model=RecordOut)
def create_record(payload: RecordCreate, db: Session = Depends(get_db), user: User = Depends(_require_records_access)):
    # basic uniqueness on case number
    existing = db.query(Record).filter(Record.case_number == payload.case_number.strip()).first()
    if existing:
        raise HTTPException(status_code=409, detail="A record with this case number already exists")
    rec = Record(**payload.model_dump())
    rec.case_number = rec.case_number.strip()
    rec.full_name = rec.full_name.strip()
    db.add(rec)
    db.add(AuditLog(actor=user.name, department=user.department, action=f"registered record {rec.case_number}"))
    db.commit()
    db.refresh(rec)
    return rec


@router.get("/{record_id}", response_model=RecordOut)
def get_record(record_id: int, db: Session = Depends(get_db), user: User = Depends(_require_records_access)):
    rec = db.query(Record).filter(Record.id == record_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Record not found")
    db.add(AuditLog(actor=user.name, department=user.department, action=f"viewed record {rec.case_number}"))
    db.commit()
    return rec
