from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Alert, Report, User
from ..auth import get_current_user, require_official
from ..ai_service import ai_service

router = APIRouter(prefix="/ai", tags=["ai"])


class TriageRequest(BaseModel):
    text: str = Field(default="", max_length=2000)
    kind: str = Field(default="", max_length=60)
    area: str = Field(default="", max_length=120)


class TriageResponse(BaseModel):
    suggested_kind: str
    urgency: str
    urgency_score: int
    recommended_department: str
    confidence: float
    tags: list[str]
    rationale: str
    recommended_action: str
    disclaimer: str


class Hotspot(BaseModel):
    area: str
    count: int
    urgent_signals: int


class RiskFlag(BaseModel):
    area: str
    risk_level: str
    score: int


class InsightsResponse(BaseModel):
    top_hotspots: list[Hotspot]
    top_report_types: list[dict]
    risk_flags: list[RiskFlag]
    summary: str
    disclaimer: str


class DuplicateCheckRequest(BaseModel):
    text: str = Field(default="", max_length=2000)
    area: str = Field(default="", max_length=120)


class DuplicateMatch(BaseModel):
    id: int | None = None
    kind: str | None = None
    area: str | None = None
    similarity: float
    created_at: str | None = None


class DuplicateCheckResponse(BaseModel):
    matches: list[DuplicateMatch]
    disclaimer: str


@router.post("/triage", response_model=TriageResponse)
def triage_incident(payload: TriageRequest, user: User = Depends(get_current_user)):
    # No PII stored; this is a stateless decision-support suggestion.
    result = ai_service.analyze_incident(
        text=payload.text,
        kind_hint=payload.kind or None,
        area=payload.area or None,
    )
    return result


@router.get("/insights", response_model=InsightsResponse)
def ai_insights(db: Session = Depends(get_db), user: User = Depends(require_official)):
    # Officials only. Use aggregated data; do not expose reporter PII.
    alerts = [
        {"location": a.location, "status": a.status, "type": a.type}
        for a in db.query(Alert).order_by(Alert.created_at.desc()).limit(500).all()
    ]
    reports = [
        {"area": r.area, "kind": r.kind, "description": r.description}
        for r in db.query(Report).order_by(Report.created_at.desc()).limit(500).all()
    ]
    return ai_service.compute_insights(alerts=alerts, reports=reports)


@router.post("/duplicate-check", response_model=DuplicateCheckResponse)
def duplicate_check(payload: DuplicateCheckRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Compare against recent reports (no PII returned).
    q = db.query(Report).order_by(Report.created_at.desc())
    if payload.area.strip():
        q = q.filter(Report.area == payload.area.strip())
    candidates = [
        {
            "id": r.id,
            "kind": r.kind,
            "area": r.area,
            "description": r.description,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in q.limit(200).all()
    ]
    matches = ai_service.detect_duplicates(payload.text, candidates)
    return {
        "matches": matches,
        "disclaimer": "Possible duplicates are similarity-based suggestions; verify before merging/closing.",
    }
