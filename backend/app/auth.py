import secrets
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session
from .database import get_db
from .models import User


def new_token() -> str:
    return secrets.token_urlsafe(32)


def get_current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    user = db.query(User).filter(User.token == token, User.active == True).first()  # noqa: E712
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session")
    return user


def require_official(user: User = Depends(get_current_user)) -> User:
    if user.role != "official":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Official access required")
    return user


def require_department(*departments: str):
    def dep(user: User = Depends(require_official)) -> User:
        if user.department not in departments:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied for this department")
        return user

    return dep
