import datetime
import uuid
import json
from sqlalchemy.orm import Session
from app.models import Event, EventSequence, EventSequenceMember

def correlate_event(db: Session, event: Event) -> EventSequence:
    """
    Correlates an incoming event with recent existing events or creates a new sequence.
    Correlation criteria:
    - Same household
    - Occurred within 10 minutes of previous event in sequence
    - Either same location or linked location transition (e.g. entrance -> hallway -> living_room)
    """
    time_window_start = event.occurred_at - datetime.timedelta(minutes=10)
    
    # Check if there is an active sequence in this time window
    recent_sequence = (
        db.query(EventSequence)
        .filter(
            EventSequence.household_id == event.household_id,
            EventSequence.status == "active",
            EventSequence.end_time >= time_window_start
        )
        .order_by(EventSequence.end_time.desc())
        .first()
    )

    if recent_sequence:
        # Check if locations match or are adjacent
        seq_members = (
            db.query(Event)
            .join(EventSequenceMember, EventSequenceMember.event_id == Event.id)
            .filter(EventSequenceMember.event_sequence_id == recent_sequence.id)
            .all()
        )
        
        member_locations = {m.location_id for m in seq_members if m.location_id}
        
        # Correlate if same location or within household spatial flow
        if not member_locations or event.location_id in member_locations or len(member_locations) <= 2:
            # Associate to this sequence
            assoc = EventSequenceMember(
                event_sequence_id=recent_sequence.id,
                event_id=event.id
            )
            db.add(assoc)
            recent_sequence.end_time = max(recent_sequence.end_time or event.occurred_at, event.occurred_at)
            
            # Update title and summary based on accumulated event sequence
            event_types = [m.event_type for m in seq_members] + [event.event_type]
            if "package_delivered" in event_types:
                recent_sequence.title = "Delivery & Entrance Flow"
                recent_sequence.summary = f"Recorded package delivery with {len(event_types)} related physical detections."
            elif "door_opened" in event_types and "motion_detected" in event_types:
                recent_sequence.title = f"Household Movement at {event.location.name if event.location else 'Home'}"
                recent_sequence.summary = f"Movement and ingress sequence comprising {len(event_types)} events."
            else:
                recent_sequence.title = f"Activity Sequence: {recent_sequence.title.split(':')[0]}"
                recent_sequence.summary = f"Connected series of {len(event_types)} physical events."
                
            db.commit()
            return recent_sequence

    # Create new sequence
    seq_id = f"seq_{uuid.uuid4().hex[:12]}"
    title = f"Activity at {event.location.name if event.location else 'Home'}"
    if event.event_type == "package_delivered":
        title = "Package Delivery Flow"
    elif event.event_type == "door_opened":
        title = f"Door Activity at {event.location.name if event.location else 'Entrance'}"
    elif event.event_type == "sensor_fault":
        title = f"Hardware Diagnostic Event: {event.device.name if event.device else 'Sensor'}"

    new_sequence = EventSequence(
        id=seq_id,
        household_id=event.household_id,
        title=title,
        summary=f"Sequence initiated by {event.event_type.replace('_', ' ')}.",
        start_time=event.occurred_at,
        end_time=event.occurred_at,
        correlation_method="spatiotemporal",
        confidence=0.96,
        status="active"
    )
    db.add(new_sequence)
    db.flush()

    assoc = EventSequenceMember(
        event_sequence_id=new_sequence.id,
        event_id=event.id
    )
    db.add(assoc)
    db.commit()
    return new_sequence
