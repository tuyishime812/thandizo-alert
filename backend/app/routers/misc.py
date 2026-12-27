from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Notice, MissingPerson, Contact, Evidence, Patrol, AuditLog, User
from ..schemas import (
    NoticeCreate, NoticeOut, MissingCreate, MissingOut,
    ContactCreate, ContactOut, EvidenceCreate, EvidenceOut, PatrolCreate, PatrolOut,
)
from ..auth import get_current_user, require_official

router = APIRouter(tags=["misc"])


# --- Notices ---
@router.get("/notices", response_model=list[NoticeOut])
def list_notices(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Notice).order_by(Notice.created_at.desc()).limit(100).all()


@router.post("/notices", response_model=NoticeOut)
def create_notice(payload: NoticeCreate, db: Session = Depends(get_db), user: User = Depends(require_official)):
    if user.department not in ("Police", "Administrator"):
        raise HTTPException(status_code=403, detail="Only police or administrators can post notices")
    notice = Notice(message=payload.message.strip(), author=user.name)
    db.add(notice)
    db.commit()
    db.refresh(notice)
    return notice


# --- Missing persons ---
@router.get("/missing", response_model=list[MissingOut])
def list_missing(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(MissingPerson).order_by(MissingPerson.created_at.desc()).limit(100).all()


@router.post("/missing", response_model=MissingOut)
def create_missing(payload: MissingCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    item = MissingPerson(name=payload.name.strip(), last_seen=payload.last_seen.strip(), reporter_name=user.name)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


# --- Contacts (per-citizen) ---
@router.get("/contacts", response_model=list[ContactOut])
def list_contacts(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Contact).filter(Contact.user_id == user.id).order_by(Contact.id.desc()).all()


@router.post("/contacts", response_model=ContactOut)
def create_contact(payload: ContactCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    c = Contact(user_id=user.id, name=payload.name.strip(), phone=payload.phone.strip())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.delete("/contacts/{contact_id}")
def delete_contact(contact_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    c = db.query(Contact).filter(Contact.id == contact_id, Contact.user_id == user.id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Contact not found")
    db.delete(c)
    db.commit()
    return {"ok": True}


# --- Evidence (police) ---
def _police_only(user: User = Depends(require_official)) -> User:
    if user.department not in ("Police", "Administrator"):
        raise HTTPException(status_code=403, detail="Police access required")
    return user


@router.get("/evidence", response_model=list[EvidenceOut])
def list_evidence(db: Session = Depends(get_db), user: User = Depends(_police_only)):
    return db.query(Evidence).order_by(Evidence.created_at.desc()).limit(100).all()


@router.post("/evidence", response_model=EvidenceOut)
def create_evidence(payload: EvidenceCreate, db: Session = Depends(get_db), user: User = Depends(_police_only)):
    ev = Evidence(description=payload.description.strip(), filename=payload.filename.strip(), added_by=user.name)
    db.add(ev)
    db.add(AuditLog(actor=user.name, department=user.department, action=f"added evidence: {payload.description[:60]}"))
    db.commit()
    db.refresh(ev)
    return ev


# --- Patrols (police) ---
@router.get("/patrols", response_model=list[PatrolOut])
def list_patrols(db: Session = Depends(get_db), user: User = Depends(_police_only)):
    return db.query(Patrol).order_by(Patrol.created_at.desc()).limit(100).all()


@router.post("/patrols", response_model=PatrolOut)
def create_patrol(payload: PatrolCreate, db: Session = Depends(get_db), user: User = Depends(_police_only)):
    p = Patrol(area=payload.area.strip(), assigned_by=user.name)
    db.add(p)
    db.add(AuditLog(actor=user.name, department=user.department, action=f"assigned patrol: {p.area}"))
    db.commit()
    db.refresh(p)
    return p
