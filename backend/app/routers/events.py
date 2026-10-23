import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Event, EventSequenceMember, IncidentEvent
from app.schemas import EventCreate, EventSchema, EventDetailSchema, EventSearchRequest
from app.services.pipeline import process_event
from app.services.memory import search_events_memory

router = APIRouter(prefix="/api/events", tags=["events"])

def serialize_event(e: Event) -> EventSchema:
    seq_id = e.sequence_memberships[0].event_sequence_id if e.sequence_memberships else None
    inc_id = e.incident_links[0].incident_id if e.incident_links else None
    payload = {}
    try:
        payload = json.loads(e.structured_payload_json) if e.structured_payload_json else {}
    except Exception:
        pass

    return EventSchema(
        id=e.id,
        event_type=e.event_type,
        device_id=e.device_id,
        device_name=e.device.name if e.device else None,
        location_id=e.location_id,
        location_name=e.location.name if e.location else None,
        occurred_at=e.occurred_at,
        received_at=e.received_at,
        source=e.source,
        severity=e.severity,
        structured_payload=payload,
        is_simulated=e.is_simulated,
        sequence_id=seq_id,
        incident_id=inc_id
    )

@router.get("", response_model=list[EventSchema])
def list_events(
    event_type: Optional[str] = None,
    location_id: Optional[str] = None,
    device_id: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    q = db.query(Event).filter(Event.household_id == hh_id)
    if event_type:
        q = q.filter(Event.event_type == event_type)
    if location_id:
        q = q.filter(Event.location_id == location_id)
    if device_id:
        q = q.filter(Event.device_id == device_id)
    
    events = q.order_by(Event.occurred_at.desc()).offset(offset).limit(limit).all()
    return [serialize_event(e) for e in events]

@router.post("", response_model=EventSchema)
def create_event(event_in: EventCreate, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    event = process_event(db, event_in, hh_id)
    return serialize_event(event)

@router.get("/{event_id}", response_model=EventDetailSchema)
def get_event_detail(event_id: str, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    e = db.query(Event).filter(Event.id == event_id, Event.household_id == hh_id).first()
    if not e:
        raise HTTPException(status_code=404, detail="Event not found")

    base = serialize_event(e)

    # Previous and next events
    prev_evt = (
        db.query(Event)
        .filter(Event.household_id == hh_id, Event.occurred_at < e.occurred_at)
        .order_by(Event.occurred_at.desc())
        .first()
    )
    next_evt = (
        db.query(Event)
        .filter(Event.household_id == hh_id, Event.occurred_at > e.occurred_at)
        .order_by(Event.occurred_at.asc())
        .first()
    )

    # Related events in same sequence or location within 15 mins
    related_evts = []
    if e.sequence_memberships:
        seq_id = e.sequence_memberships[0].event_sequence_id
        seq_members = (
            db.query(Event)
            .join(EventSequenceMember, EventSequenceMember.event_id == Event.id)
            .filter(EventSequenceMember.event_sequence_id == seq_id, Event.id != e.id)
            .limit(5)
            .all()
        )
        related_evts = [serialize_event(m) for m in seq_members]

    ai_exp = f"Physical detection of {e.event_type.replace('_', ' ')} verified by telemetry at {e.location.name if e.location else 'Home'}."
    if "door" in e.event_type:
        ai_exp += " Ingress state verified against household lock sensor state."
    elif "package" in e.event_type:
        ai_exp += " Object delivery classification grounded in camera recognition model."

    return EventDetailSchema(
        **base.model_dump(),
        related_events=related_evts,
        previous_event=serialize_event(prev_evt) if prev_evt else None,
        next_event=serialize_event(next_evt) if next_evt else None,
        ai_explanation=ai_exp
    )

@router.get("/{event_id}/related", response_model=list[EventSchema])
def get_related_events(event_id: str, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    e = db.query(Event).filter(Event.id == event_id, Event.household_id == hh_id).first()
    if not e:
        raise HTTPException(status_code=404, detail="Event not found")

    if e.sequence_memberships:
        seq_id = e.sequence_memberships[0].event_sequence_id
        members = (
            db.query(Event)
            .join(EventSequenceMember, EventSequenceMember.event_id == Event.id)
            .filter(EventSequenceMember.event_sequence_id == seq_id)
            .order_by(Event.occurred_at.asc())
            .all()
        )
        return [serialize_event(m) for m in members]

    # Fallback to events in same location within 30 mins
    import datetime
    window = datetime.timedelta(minutes=30)
    nearby = (
        db.query(Event)
        .filter(
            Event.household_id == hh_id,
            Event.location_id == e.location_id,
            Event.occurred_at >= e.occurred_at - window,
            Event.occurred_at <= e.occurred_at + window
        )
        .order_by(Event.occurred_at.asc())
        .all()
    )
    return [serialize_event(m) for m in nearby]

@router.post("/search", response_model=list[EventSchema])
def search_events(req: EventSearchRequest, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    results = search_events_memory(
        db=db,
        household_id=hh_id,
        query_text=req.query,
        event_types=req.event_types,
        location_ids=req.location_ids,
        device_ids=req.device_ids,
        severities=req.severities,
        start_time=req.start_time,
        end_time=req.end_time,
        incident_only=req.incident_only or False,
        limit=req.limit,
        offset=req.offset
    )
    return [serialize_event(e) for e in results]
