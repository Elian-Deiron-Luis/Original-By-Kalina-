"""Email-code accounts for the customer app.

The flow is passwordless:
1. The customer writes an email and asks for a code.
2. The backend makes a random 6-digit code, stores only its hash and
   emails the code through Resend.
3. The customer types the code and gets a session token.

Every check lives on the server. The frontend only shows the result.
"""

import hashlib
import os
import re
import secrets
from datetime import datetime, timedelta, timezone

import resend
from fastapi import Depends, Header, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .database import get_db
from .models import CustomerAccount, CustomerSession, EmailCode, now_iso

CODE_TTL_MINUTES = 5
RESEND_COOLDOWN_SECONDS = 60
MAX_SENDS_PER_EMAIL_HOUR = 5
MAX_SENDS_PER_IP_HOUR = 20
MAX_ATTEMPTS = 5
SESSION_DAYS = 30
PBKDF2_ITERATIONS = 120_000

EMAIL_PATTERN = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")

RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
FROM_EMAIL = os.getenv("FROM_EMAIL", "").strip()


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(value: datetime) -> str:
    return value.isoformat()


def _parse(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


def normalize_email(value: str) -> str:
    return value.strip().lower()


def validate_email(value: str) -> str:
    email = normalize_email(value)
    if len(email) > 160 or not EMAIL_PATTERN.match(email):
        raise HTTPException(status_code=400, detail="Write a valid email address.")
    return email


def hash_code(code: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256", code.encode("utf-8"), salt.encode("utf-8"), PBKDF2_ITERATIONS
    ).hex()


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()[:60]
    return (request.client.host if request.client else "")[:60]


def _email_html(code: str) -> str:
    return f"""<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#FAF6F0;font-family:Inter,-apple-system,'Segoe UI',sans-serif;color:#241C18;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF6F0;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border:1px solid #E9DDD1;border-radius:18px;padding:36px 32px;">
            <tr>
              <td align="center" style="padding-bottom:8px;">
                <div style="font-family:'Cormorant Garamond',Georgia,'Times New Roman',serif;font-size:26px;font-weight:700;letter-spacing:1px;color:#241C18;">
                  Original By Kalina
                </div>
                <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#7B6E64;padding-top:6px;">
                  The studio edit
                </div>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:28px 0 8px;">
                <div style="font-size:15px;color:#4A3F38;">Your verification code is</div>
                <div style="font-size:40px;font-weight:700;letter-spacing:10px;color:#B4533A;padding:14px 0 6px;">
                  {code}
                </div>
                <div style="font-size:13px;color:#7B6E64;">
                  This code expires in {CODE_TTL_MINUTES} minutes.
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding-top:24px;border-top:1px solid #E9DDD1;">
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#4A3F38;">
                  Type this code in the Original By Kalina shop to open your account.
                  If you did not ask for this code, you can ignore this email.
                </p>
                <p style="margin:0;font-size:12px;color:#7B6E64;">
                  Never share this code with anyone.
                </p>
              </td>
            </tr>
          </table>
          <div style="max-width:520px;padding-top:18px;font-size:11px;color:#7B6E64;text-align:center;">
            Original By Kalina · Santo Domingo · 809-495-9620
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>"""


def send_verification_email(to_email: str, code: str) -> None:
    """Send the code with the official Resend SDK."""
    if not RESEND_API_KEY or not FROM_EMAIL:
        raise RuntimeError("Email is not configured. Set RESEND_API_KEY and FROM_EMAIL.")
    resend.api_key = RESEND_API_KEY
    resend.Emails.send(
        {
            "from": FROM_EMAIL,
            "to": [to_email],
            "subject": "Your Original By Kalina verification code",
            "html": _email_html(code),
            "text": (
                f"Your Original By Kalina code is {code}. "
                f"It expires in {CODE_TTL_MINUTES} minutes. Never share it."
            ),
        }
    )


def _count_codes(db: Session, since: str, **filters: object) -> int:
    stmt = select(func.count()).select_from(EmailCode).where(EmailCode.created_at >= since)
    for column, value in filters.items():
        stmt = stmt.where(getattr(EmailCode, column) == value)
    return db.scalar(stmt) or 0


def request_code(db: Session, raw_email: str, ip: str) -> dict[str, object]:
    """Make a code and email it. Used by both register and resend."""
    email = validate_email(raw_email)
    now = _now()

    last = db.scalars(
        select(EmailCode)
        .where(EmailCode.email == email)
        .order_by(EmailCode.id.desc())
    ).first()
    if last is not None:
        wait = RESEND_COOLDOWN_SECONDS - int((now - _parse(last.created_at)).total_seconds())
        if wait > 0:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Wait {wait} seconds before asking for a new code.",
                headers={"Retry-After": str(wait)},
            )

    hour_ago = _iso(now - timedelta(hours=1))
    if _count_codes(db, hour_ago, email=email) >= MAX_SENDS_PER_EMAIL_HOUR:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many codes for this email. Try again later.",
        )
    if ip and _count_codes(db, hour_ago, request_ip=ip) >= MAX_SENDS_PER_IP_HOUR:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many codes from this connection. Try again later.",
        )

    account = db.scalars(
        select(CustomerAccount).where(func.lower(CustomerAccount.email) == email)
    ).first()
    if account is None:
        account = CustomerAccount(email=email, created_at=now_iso(), updated_at=now_iso())
        db.add(account)
        db.flush()

    # Only the newest code can be used.
    for old in db.scalars(
        select(EmailCode).where(EmailCode.email == email, EmailCode.used_at == "")
    ).all():
        old.used_at = now_iso()

    code = f"{secrets.randbelow(1_000_000):06d}"
    salt = secrets.token_hex(16)
    row = EmailCode(
        email=email,
        code_hash=hash_code(code, salt),
        code_salt=salt,
        expires_at=_iso(now + timedelta(minutes=CODE_TTL_MINUTES)),
        request_ip=ip,
        created_at=_iso(now),
    )
    db.add(row)
    db.commit()

    try:
        send_verification_email(email, code)
    except Exception as exc:  # noqa: BLE001 - any send failure means no code
        db.delete(row)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="We could not send the email right now. Please try again.",
        ) from exc

    return {
        "ok": True,
        "cooldown_seconds": RESEND_COOLDOWN_SECONDS,
        "expires_in_seconds": CODE_TTL_MINUTES * 60,
    }


def verify_code(db: Session, raw_email: str, raw_code: str) -> tuple[str, str]:
    """Check a code and return (session token, session expiry)."""
    email = validate_email(raw_email)
    code = raw_code.strip()
    now = _now()

    row = db.scalars(
        select(EmailCode)
        .where(EmailCode.email == email, EmailCode.used_at == "")
        .order_by(EmailCode.id.desc())
    ).first()
    if row is None:
        raise HTTPException(
            status_code=400, detail="Ask for a new code first."
        )
    if _parse(row.expires_at) <= now:
        raise HTTPException(
            status_code=400, detail="That code expired. Ask for a new one."
        )
    if row.attempts >= MAX_ATTEMPTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many wrong tries. Ask for a new code.",
        )
    if not re.fullmatch(r"\d{6}", code) or not secrets.compare_digest(
        hash_code(code, row.code_salt), row.code_hash
    ):
        row.attempts += 1
        db.commit()
        left = MAX_ATTEMPTS - row.attempts
        detail = (
            "That code is not right. Check your email and try again."
            if left > 0
            else "Too many wrong tries. Ask for a new code."
        )
        raise HTTPException(status_code=400, detail=detail)

    row.used_at = _iso(now)
    account = db.scalars(
        select(CustomerAccount).where(func.lower(CustomerAccount.email) == email)
    ).first()
    if account is None:
        account = CustomerAccount(email=email, created_at=now_iso(), updated_at=now_iso())
        db.add(account)
    account.verified_at = _iso(now)
    account.updated_at = _iso(now)

    token = secrets.token_urlsafe(32)
    expires = now + timedelta(days=SESSION_DAYS)
    db.add(
        CustomerSession(
            email=email,
            token_hash=hash_token(token),
            created_at=_iso(now),
            expires_at=_iso(expires),
        )
    )
    db.commit()
    return token, _iso(expires)


def require_customer(
    authorization: str = Header(default=""),
    db: Session = Depends(get_db),
) -> str:
    """FastAPI dependency: the verified customer email for this request."""
    prefix = "bearer "
    token = (
        authorization[len(prefix) :].strip()
        if authorization.lower().startswith(prefix)
        else ""
    )
    if not token:
        raise HTTPException(status_code=401, detail="Sign in with your email first.")

    session = db.scalars(
        select(CustomerSession).where(CustomerSession.token_hash == hash_token(token))
    ).first()
    if session is None or _parse(session.expires_at) <= _now():
        raise HTTPException(status_code=401, detail="Your session expired. Sign in again.")

    account = db.scalars(
        select(CustomerAccount).where(
            func.lower(CustomerAccount.email) == session.email,
            CustomerAccount.verified_at != "",
        )
    ).first()
    if account is None:
        raise HTTPException(status_code=401, detail="Verify your email first.")
    return session.email
