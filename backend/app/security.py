import base64
import hashlib
import hmac
import ipaddress
import json
import secrets
import time
from enum import Enum
from typing import Optional
from urllib.parse import urlparse

from fastapi import Header, HTTPException, status

from app.config import settings


# -----------------------------------------------------------------------------
# Password Hashing (stdlib scrypt — no external crypto dependency required)
# -----------------------------------------------------------------------------

def hash_password(password: str, salt: Optional[bytes] = None) -> str:
    salt_bytes = salt or secrets.token_bytes(16)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt_bytes, n=2**14, r=8, p=1)
    return f"scrypt${base64.b64encode(salt_bytes).decode()}${base64.b64encode(derived).decode()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, salt_b64, hash_b64 = stored_hash.split("$", 2)
        if algo != "scrypt":
            return False
        salt_bytes = base64.b64decode(salt_b64.encode())
        expected = base64.b64decode(hash_b64.encode())
        derived = hashlib.scrypt(password.encode("utf-8"), salt=salt_bytes, n=2**14, r=8, p=1)
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


# -----------------------------------------------------------------------------
# Stateless HMAC-Signed Session Tokens
# -----------------------------------------------------------------------------

def create_access_token(user_id: str, household_id: str, role: str = "member", ttl_seconds: int = 86400) -> str:
    payload = {
        "sub": user_id,
        "hh": household_id,
        "role": role,
        "exp": int(time.time()) + ttl_seconds,
    }
    payload_b64 = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).decode().rstrip("=")
    sig = hmac.new(settings.SECRET_KEY.encode("utf-8"), payload_b64.encode("utf-8"), hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).decode().rstrip("=")
    return f"{payload_b64}.{sig_b64}"


def verify_access_token(token: str) -> dict:
    try:
        payload_b64, sig_b64 = token.split(".", 1)
        expected_sig = hmac.new(settings.SECRET_KEY.encode("utf-8"), payload_b64.encode("utf-8"), hashlib.sha256).digest()
        expected_b64 = base64.urlsafe_b64encode(expected_sig).decode().rstrip("=")
        if not hmac.compare_digest(sig_b64, expected_b64):
            raise ValueError("Invalid signature")
        padded = payload_b64 + "=" * (-len(payload_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode()).decode())
        if int(payload.get("exp", 0)) < int(time.time()):
            raise ValueError("Token expired")
        return payload
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired access token") from exc


def get_active_household_id(authorization: Optional[str] = Header(default=None)) -> str:
    """
    Returns authenticated household ID when AUTH_ENABLED=true.
    Falls back to DEFAULT_HOUSEHOLD_ID only when AUTH_ENABLED=false (local/demo mode).
    """
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        payload = verify_access_token(token)
        hh_id = payload.get("hh")
        if hh_id:
            return str(hh_id)
    if settings.AUTH_ENABLED:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Provide a valid Bearer token.",
        )
    return settings.DEFAULT_HOUSEHOLD_ID


# -----------------------------------------------------------------------------
# SSRF Protection for User-Configured Integration URLs
# -----------------------------------------------------------------------------

def validate_safe_external_url(url: str, allow_private: bool = False) -> str:
    """
    Validates that a configured integration URL uses http/https and does not
    target link-local metadata endpoints or disallowed private networks.
    """
    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https"):
        raise ValueError("Integration URL must use http or https.")
    host = parsed.hostname
    if not host:
        raise ValueError("Integration URL must include a valid hostname.")

    lowered = host.lower()
    if lowered in ("169.254.169.254", "metadata.google.internal"):
        raise ValueError("Cloud metadata endpoints are strictly forbidden.")

    try:
        ip = ipaddress.ip_address(lowered)
        if ip.is_link_local or ip.is_multicast or ip.is_unspecified:
            raise ValueError("Disallowed IP address range for integration URL.")
        if not allow_private and (ip.is_private or ip.is_loopback):
            raise ValueError("Private/loopback URLs are blocked unless explicitly enabled.")
    except ValueError as err:
        # Hostname is a DNS name unless it matched one of our explicit errors above
        if "Disallowed" in str(err) or "Private" in str(err) or "forbidden" in str(err):
            raise
    return url.rstrip("/")


# -----------------------------------------------------------------------------
# Centralized Action Authorization Layer
# -----------------------------------------------------------------------------

class ActionRisk(str, Enum):
    READ_ONLY = "read_only"
    LOW_RISK = "low_risk"
    REQUIRES_CONFIRMATION = "requires_confirmation"
    PROHIBITED = "prohibited"


ACTION_RISK_POLICY: dict[str, ActionRisk] = {
    "get_home_state": ActionRisk.READ_ONLY,
    "get_recent_events": ActionRisk.READ_ONLY,
    "search_events": ActionRisk.READ_ONLY,
    "get_incidents": ActionRisk.READ_ONLY,
    "get_predictions": ActionRisk.READ_ONLY,
    "get_device_status": ActionRisk.READ_ONLY,
    "notify_user": ActionRisk.LOW_RISK,
    "create_incident": ActionRisk.LOW_RISK,
    "acknowledge_incident": ActionRisk.LOW_RISK,
    "toggle_light": ActionRisk.REQUIRES_CONFIRMATION,
    "set_mode": ActionRisk.REQUIRES_CONFIRMATION,
    "unlock_door": ActionRisk.PROHIBITED,
    "disarm_security": ActionRisk.PROHIBITED,
    "disable_camera": ActionRisk.PROHIBITED,
    "delete_audit_log": ActionRisk.PROHIBITED,
}


def authorize_action(action_type: str, user_confirmed: bool = False) -> tuple[bool, str]:
    """
    Central policy check preventing LLMs or automations from executing
    prohibited or unapproved consequential physical actions.
    """
    risk = ACTION_RISK_POLICY.get(action_type, ActionRisk.REQUIRES_CONFIRMATION)
    if risk == ActionRisk.PROHIBITED:
        return False, f"Action '{action_type}' is prohibited for autonomous execution."
    if risk == ActionRisk.REQUIRES_CONFIRMATION and not user_confirmed:
        return False, f"Action '{action_type}' requires explicit human confirmation."
    return True, f"Action '{action_type}' authorized ({risk.value})."
