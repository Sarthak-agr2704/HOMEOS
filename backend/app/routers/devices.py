import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Device, Event
from app.schemas import DeviceSchema, EventSchema
from app.routers.events import serialize_event

router = APIRouter(prefix="/api/devices", tags=["devices"])

def serialize_device(d: Device) -> DeviceSchema:
    meta = {}
    try:
        meta = json.loads(d.metadata_json or "{}")
    except Exception:
        pass
    return DeviceSchema(
        id=d.id,
        name=d.name,
        type=d.type,
        location_id=d.location_id,
        location_name=d.location.name if d.location else None,
        integration_source=d.integration_source,
        connection_status=d.connection_status,
        battery_level=d.battery_level,
        last_seen_at=d.last_seen_at,
        metadata=meta
    )

@router.get("", response_model=list[DeviceSchema])
def list_devices(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    devices = db.query(Device).filter(Device.household_id == hh_id).all()
    return [serialize_device(d) for d in devices]

@router.get("/{device_id}")
def get_device_detail(device_id: str, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    d = db.query(Device).filter(Device.id == device_id, Device.household_id == hh_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Device not found")

    recent_evts = (
        db.query(Event)
        .filter(Event.household_id == hh_id, Event.device_id == d.id)
        .order_by(Event.occurred_at.desc())
        .limit(10)
        .all()
    )

    return {
        "device": serialize_device(d),
        "recent_events": [serialize_event(e) for e in recent_evts]
    }
