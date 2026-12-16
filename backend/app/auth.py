import secrets

from fastapi import Header, HTTPException, status

from .config import OWNER_PASSWORD


def require_owner(x_owner_key: str = Header(default="")) -> None:
    """Owner routes need the passcode in the X-Owner-Key header."""
    if not x_owner_key or not secrets.compare_digest(x_owner_key, OWNER_PASSWORD):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Owner login required.",
        )
