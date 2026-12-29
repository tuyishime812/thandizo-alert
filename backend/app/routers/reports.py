from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Report, User, AuditLog
from ..schemas import ReportCreate, ReportOut
from ..auth import get_current_user, require_official
from ..security import rate_limit
from ..config import RATE_LIMIT_WRITE_PER_MIN

router = APIRouter(prefix="/reports", tags=["reports"])

ALLOWED_KINDS = {
    "Theft / robbery",
    "Assault",
    "Gender-based violence",
    "Suspicious activity",
    "Traffic incident",
    "Fire / hazard",
    "Other",
}


@router.post("", response_model=ReportOut)
def create_report(
    payload: ReportCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    _rl: None = Depends(rate_limit("report_create", RATE_LIMIT_WRITE_PER_MIN, 60)),
):
    kind = payload.kind.strip()
    area = payload.area.strip()
    description = payload.description.strip()
    if kind not in ALLOWED_KINDS:
        # allow custom but bounded; keep original if non-empty to avoid blocking demo
        if not kind:
            raise HTTPException(status_code=400, detail="Report type is required")
    if not area or not description:
        raise HTTPException(status_code=400, detail="Area and description are required")

    report = Report(
        kind=kind[:60],
        area=area[:120],
        description=description[:2000],
        anonymous=payload.anonymous,
        reporter_name="" if payload.anonymous else user.name,
    )
    db.add(report)
    db.add(AuditLog(actor=user.name, department=user.department or "Citizen", action=f"submitted report ({report.kind})"))
    db.commit()
    db.refresh(report)
    return report


@router.get("", response_model=list[ReportOut])
def list_reports(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Citizens can see reports (community transparency) but reporter name is hidden when anonymous.
    # For production restrict visibility/scope as required by policy.
    return db.query(Report).order_by(Report.created_at.desc()).limit(200).all()


@router.post("/{report_id}/verify", response_model=ReportOut)
def verify_report(report_id: int, db: Session = Depends(get_db), user: User = Depends(require_official)):
    if user.department not in ("Police", "Administrator"):
        raise HTTPException(status_code=403, detail="Only police can verify reports")
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if not report.verified:
        report.verified = True
        db.add(AuditLog(actor=user.name, department=user.department, action=f"verified report #{report.id}"))
        db.commit()
        db.refresh(report)
    return report
