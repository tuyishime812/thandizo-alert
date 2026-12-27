from datetime import datetime
from pydantic import BaseModel, Field
from typing import Optional, List


# --- Auth ---
class LoginRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    phone: str = Field(default="", max_length=40)
    role: str = Field(pattern="^(citizen|official)$")
    department: str = Field(default="", max_length=60)


class UserOut(BaseModel):
    id: int
    name: str
    phone: str
    role: str
    department: str
    active: bool

    class Config:
        from_attributes = True


class LoginResponse(BaseModel):
    token: str
    user: UserOut


# --- Alerts ---
class AlertCreate(BaseModel):
    type: str = Field(min_length=1, max_length=40)
    location: str = Field(min_length=1, max_length=120)
    note: str = Field(default="", max_length=1000)


class AlertOut(BaseModel):
    id: int
    ref: str
    type: str
    location: str
    status: str
    note: str
    reporter_name: str
    reporter_phone: str
    user_id: Optional[int] = None
    created_at: datetime
    dispatched_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    wait_seconds: Optional[int] = None

    class Config:
        from_attributes = True


class AlertStatusUpdate(BaseModel):
    status: str = Field(pattern="^(Dispatched|Resolved|Cancelled)$")


# --- Reports ---
class ReportCreate(BaseModel):
    kind: str = Field(min_length=1, max_length=60)
    area: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=2000)
    anonymous: bool = False


class ReportOut(BaseModel):
    id: int
    kind: str
    area: str
    description: str
    anonymous: bool
    verified: bool
    reporter_name: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Records ---
class RecordCreate(BaseModel):
    case_number: str = Field(min_length=1, max_length=60)
    full_name: str = Field(min_length=1, max_length=200)
    status: str = "Suspect"
    offence: str = ""
    other_names: str = ""
    gender: str = ""
    date_of_birth: str = ""
    place_of_birth: str = ""
    national_id: str = ""
    village: str = ""
    traditional_authority: str = ""
    district: str = ""
    current_residence: str = ""
    father_name: str = ""
    father_phone: str = ""
    mother_name: str = ""
    mother_phone: str = ""
    relatives: str = ""
    next_of_kin: str = ""
    relationship: str = ""
    incident_date: str = ""
    incident_location: str = ""
    investigating_officer: str = ""
    court_outcome: str = ""


class RecordOut(RecordCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# --- Notices ---
class NoticeCreate(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


class NoticeOut(BaseModel):
    id: int
    message: str
    author: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Missing ---
class MissingCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    last_seen: str = Field(min_length=1, max_length=300)


class MissingOut(BaseModel):
    id: int
    name: str
    last_seen: str
    status: str
    reporter_name: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Contacts ---
class ContactCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    phone: str = Field(min_length=1, max_length=40)


class ContactOut(BaseModel):
    id: int
    name: str
    phone: str

    class Config:
        from_attributes = True


# --- Evidence / Patrol ---
class EvidenceCreate(BaseModel):
    description: str = Field(min_length=1, max_length=2000)
    filename: str = ""


class EvidenceOut(BaseModel):
    id: int
    description: str
    filename: str
    added_by: str
    created_at: datetime

    class Config:
        from_attributes = True


class PatrolCreate(BaseModel):
    area: str = Field(min_length=1, max_length=120)


class PatrolOut(BaseModel):
    id: int
    area: str
    assigned_by: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Admin ---
class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    department: str = Field(min_length=1, max_length=60)
    phone: str = ""


class UserToggle(BaseModel):
    active: bool


class SettingOut(BaseModel):
    key: str
    value: str

    class Config:
        from_attributes = True


class SettingUpdate(BaseModel):
    value: str


# --- Stats ---
class StatsOut(BaseModel):
    total_alerts: int
    new_alerts: int
    dispatched_alerts: int
    resolved_alerts: int
    cancelled_alerts: int
    reports_total: int
    reports_by_kind: List[dict]
    reports_by_area: List[dict]
    avg_dispatch_seconds: Optional[float] = None
    monthly_trend: List[dict]
