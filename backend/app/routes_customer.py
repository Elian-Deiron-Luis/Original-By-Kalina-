"""Customer account routes: email codes, verification and sessions."""

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from .customer_auth import client_ip, request_code, verify_code
from .database import get_db
from .schemas import (
    CustomerCodeOut,
    CustomerEmailIn,
    CustomerSessionOut,
    CustomerVerifyIn,
)

router = APIRouter()


@router.post("/register", response_model=CustomerCodeOut, status_code=202)
def register(
    payload: CustomerEmailIn,
    request: Request,
    db: Session = Depends(get_db),
) -> CustomerCodeOut:
    """Ask for a code. New and existing emails get the same answer."""
    return CustomerCodeOut(**request_code(db, payload.email, client_ip(request)))


@router.post("/resend", response_model=CustomerCodeOut)
def resend(
    payload: CustomerEmailIn,
    request: Request,
    db: Session = Depends(get_db),
) -> CustomerCodeOut:
    return CustomerCodeOut(**request_code(db, payload.email, client_ip(request)))


@router.post("/verify", response_model=CustomerSessionOut)
def verify(payload: CustomerVerifyIn, db: Session = Depends(get_db)) -> CustomerSessionOut:
    token, expires_at = verify_code(db, payload.email, payload.code)
    return CustomerSessionOut(
        token=token,
        email=payload.email.strip().lower(),
        expires_at=expires_at,
    )
