from datetime import datetime, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database import get_db
from ..models import Alert, Report, User
from ..schemas import StatsOut
from ..auth import require_official

router = APIRouter(prefix="/stats", tags=["stats"])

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


@router.get("", response_model=StatsOut)
def get_stats(db: Session = Depends(get_db), user: User = Depends(require_official)):
    q = db.query(Alert)
    allowed = DEPT_TYPES.get(user.department)
    if allowed and user.department not in ("Administrator", "District admin"):
        q = q.filter(Alert.type.in_(list(allowed)))

    alerts = q.all()
    total = len(alerts)
    new = sum(1 for a in alerts if a.status == "New")
    dispatched = sum(1 for a in alerts if a.status == "Dispatched")
    resolved = sum(1 for a in alerts if a.status == "Resolved")
    cancelled = sum(1 for a in alerts if a.status == "Cancelled")

    waits = [a.wait_seconds for a in alerts if a.wait_seconds is not None]
    avg_wait = (sum(waits) / len(waits)) if waits else None

    # report aggregates (no PII)
    report_rows = db.query(Report).all()
    by_kind = {}
    by_area = {}
    for r in report_rows:
        by_kind[r.kind] = by_kind.get(r.kind, 0) + 1
        by_area[r.area] = by_area.get(r.area, 0) + 1

    # simple 6-month trend (sample-style but based on real data counts by month)
    now = datetime.utcnow()
    months = []
    for i in range(5, -1, -1):
        # approximate month windows
        start = (now.replace(day=1) - timedelta(days=30 * i)).replace(day=1)
        # end = next month
        if start.month == 12:
            end = start.replace(year=start.year + 1, month=1)
        else:
            end = start.replace(month=start.month + 1)
        count = db.query(Report).filter(Report.created_at >= start, Report.created_at < end).count()
        months.append({"label": start.strftime("%b"), "count": count})

    return StatsOut(
        total_alerts=total,
        new_alerts=new,
        dispatched_alerts=dispatched,
        resolved_alerts=resolved,
        cancelled_alerts=cancelled,
        reports_total=len(report_rows),
        reports_by_kind=[{"kind": k, "count": v} for k, v in sorted(by_kind.items())],
        reports_by_area=[{"area": k, "count": v} for k, v in sorted(by_area.items())],
        avg_dispatch_seconds=avg_wait,
        monthly_trend=months,
    )
