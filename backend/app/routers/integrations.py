from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.security import get_active_household_id
from app.services.integrations import get_all_integration_statuses, normalize_iot_payload
from app.services.pipeline import process_event

router = APIRouter(prefix="/api/integrations", tags=["integrations"])


class IoTIngestRequest(BaseModel):
    source: str = "mqtt"
    event_type: str
    device_id: Optional[str] = None
    location_id: Optional[str] = None
    severity: str = "info"
    payload: dict[str, Any] = {}


@router.get("/status")
def integration_status():
    return {"integrations": get_all_integration_statuses()}


@router.post("/ingest")
def ingest_iot_event(
    req: IoTIngestRequest,
    db: Session = Depends(get_db),
    hh_id: str = Depends(get_active_household_id),
):
    try:
        evt_in = normalize_iot_payload(
            source=req.source,
            event_type=req.event_type,
            device_id=req.device_id,
            location_id=req.location_id,
            severity=req.severity,
            payload=req.payload,
        )
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err

    created = process_event(db, evt_in, hh_id)
    return {
        "status": "ingested",
        "event_id": created.id,
        "event_type": created.event_type,
        "source": created.source,
        "is_simulated": created.is_simulated,
    }
