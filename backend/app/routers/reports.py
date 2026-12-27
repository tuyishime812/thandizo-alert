from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Report, User
from ..schemas import ReportCreate, ReportOut
from ..auth import get_current_user, require_official

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post("", response_model=ReportOut)
def create_report(payload: ReportCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    report = Report(
        kind=payload.kind.strip(),
        area=payload.area.strip(),
        description=payload.description.strip(),
        anonymous=payload.anonymous,
        reporter_name="" if payload.anonymous else user.name,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.get("", response_model=list[ReportOut])
def list_reports(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Citizens can see reports (community transparency) but we keep reporter name hidden when anonymous (already stored empty).
    # For a real deployment this would be more restricted; this matches prototype behavior.
    return db.query(Report).order_by(Report.created_at.desc()).limit(200).all()


@router.post("/{report_id}/verify", response_model=ReportOut)
def verify_report(report_id: int, db: Session = Depends(get_db), user: User = Depends(require_official)):
    if user.department not in ("Police", "Administrator"):
        raise HTTPException(status_code=403, detail="Only police can verify reports")
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.verified = True
    db.commit()
    db.refresh(report)
    return report
