import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Household, AuditLog

router = APIRouter(prefix="/api/settings", tags=["settings"])

@router.get("")
def get_system_settings(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    hh = db.query(Household).filter(Household.id == hh_id).first()

    hh_cfg = {}
    try:
        hh_cfg = json.loads(hh.configuration or "{}") if hh else {}
    except Exception:
        pass

    return {
        "household_id": hh_id,
        "household_name": hh.name if hh else settings.DEFAULT_HOUSEHOLD_NAME,
        "timezone": hh.timezone if hh else settings.TIMEZONE,
        "monitoring_mode": hh_cfg.get("monitoring_mode", "Active Intelligence"),
        "security_tier": hh_cfg.get("security_tier", "High Integrity"),
        "is_demo_mode": settings.IS_DEMO_MODE,
        "ai_provider": settings.AI_PROVIDER,
        "ai_provider_status": "Active (Deterministic Grounded Provider)" if settings.AI_PROVIDER == "deterministic" else "Configured (Bedrock)",
        "privacy": {
            "retain_raw_video": False,
            "anonymize_visitor_telemetry": True,
            "local_inference_only": True,
            "data_retention_days": 30
        },
        "event_pipeline_state": "Operational",
        "mcp_server_status": "Enabled"
    }

@router.get("/audit-logs")
def list_audit_logs(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    logs = db.query(AuditLog).filter(AuditLog.household_id == hh_id).order_by(AuditLog.created_at.desc()).limit(25).all()
    res = []
    for l in logs:
        details = {}
        try:
            details = json.loads(l.details_json or "{}")
        except Exception:
            pass
        res.append({
            "id": l.id,
            "actor": l.actor,
            "action": l.action,
            "target_type": l.target_type,
            "target_id": l.target_id,
            "timestamp": l.created_at.isoformat(),
            "details": details
        })
    return res
