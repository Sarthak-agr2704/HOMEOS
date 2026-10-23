import datetime
import json
import uuid
import asyncio
from typing import Optional, Any
from sqlalchemy.orm import Session
from fastapi import WebSocket
from app.models import Event, Location, Device
from app.schemas import EventCreate, EventSchema
from app.services.correlation import correlate_event
from app.services.guardian import evaluate_guardian_rules
from app.services.automations import evaluate_automations_for_event

class ConnectionManager:
    """Manages active WebSocket connections for live real-time event delivery."""
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect(connection)

ws_manager = ConnectionManager()

def process_event(db: Session, event_in: EventCreate, household_id: str) -> Event:
    """
    Centralized event processing pipeline:
    INGEST -> VALIDATE -> NORMALIZE -> PERSIST -> CORRELATE -> EVALUATE GUARDIAN -> EVALUATE AUTOMATIONS
    """
    now = datetime.datetime.now(datetime.timezone.utc)
    occurred_at = event_in.occurred_at or now
    if occurred_at.tzinfo is None:
        occurred_at = occurred_at.replace(tzinfo=datetime.timezone.utc)

    event_id = f"evt_{uuid.uuid4().hex[:12]}"

    # Validate location & device linkages if provided
    device = None
    if event_in.device_id:
        device = db.query(Device).filter(Device.id == event_in.device_id).first()
        if device:
            device.last_seen_at = now
            if not event_in.location_id and device.location_id:
                event_in.location_id = device.location_id

    # Persist Event
    event = Event(
        id=event_id,
        household_id=household_id,
        device_id=event_in.device_id,
        location_id=event_in.location_id,
        event_type=event_in.event_type,
        occurred_at=occurred_at,
        received_at=now,
        source=event_in.source,
        severity=event_in.severity,
        structured_payload_json=json.dumps(event_in.structured_payload or {}),
        is_simulated=event_in.is_simulated
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    # 1. Correlate with sequences
    seq = correlate_event(db, event)

    # 2. Evaluate Guardian detection rules
    incident = evaluate_guardian_rules(db, event)

    # 3. Evaluate user automations
    evaluate_automations_for_event(db, event)

    # 4. Trigger async broadcast if eventloop is running
    try:
        loop = asyncio.get_running_loop()
        if loop and loop.is_running():
            payload = {
                "type": "NEW_EVENT",
                "event": {
                    "id": event.id,
                    "event_type": event.event_type,
                    "location_name": event.location.name if event.location else "Unknown",
                    "device_name": event.device.name if event.device else "Unknown",
                    "severity": event.severity,
                    "occurred_at": str(event.occurred_at),
                    "sequence_id": seq.id if seq else None,
                    "incident_id": incident.id if incident else None
                }
            }
            asyncio.create_task(ws_manager.broadcast(payload))
    except Exception:
        pass

    return event
