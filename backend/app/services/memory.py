import datetime
import json
import re
from typing import Optional, Any
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models import Event, EventSequence, EventSequenceMember, Incident, Location, Device
from app.schemas import EventSchema, EventSequenceSchema, DailySummaryResponse

def parse_natural_language_query(query: str) -> dict[str, Any]:
    """
    Extracts structured filtering criteria from natural-language queries.
    Examples:
    - 'What happened between 7 PM and 9 PM yesterday?'
    - 'Show all package-related events this week'
    - 'Was the front door opened after the delivery?'
    - 'Show events associated with the last unresolved incident'
    """
    filters: dict[str, Any] = {}
    q = query.lower()
    now = datetime.datetime.now(datetime.timezone.utc)

    # Date range parsing
    if "yesterday" in q:
        yesterday_start = (now - datetime.timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
        yesterday_end = yesterday_start + datetime.timedelta(days=1)
        filters["start_time"] = yesterday_start
        filters["end_time"] = yesterday_end
    elif "today" in q:
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        filters["start_time"] = today_start
    elif "this week" in q:
        filters["start_time"] = now - datetime.timedelta(days=7)

    # Time of day specific (e.g., "between 7 pm and 9 pm")
    time_match = re.search(r"between\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s+and\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?", q)
    if time_match:
        h1 = int(time_match.group(1))
        m1 = int(time_match.group(2) or 0)
        meridiem1 = time_match.group(3)
        h2 = int(time_match.group(4))
        m2 = int(time_match.group(5) or 0)
        meridiem2 = time_match.group(6) or meridiem1

        if meridiem1 == "pm" and h1 < 12:
            h1 += 12
        if meridiem2 == "pm" and h2 < 12:
            h2 += 12

        base_date = filters.get("start_time") or now
        filters["start_time"] = base_date.replace(hour=h1, minute=m1, second=0, microsecond=0)
        filters["end_time"] = base_date.replace(hour=h2, minute=m2, second=0, microsecond=0)

    # Event types
    if "package" in q or "delivery" in q:
        filters["event_types"] = ["package_delivered", "package_moved", "delivery_arrived"]
    elif "door" in q or "entry" in q or "entrance" in q:
        filters["event_types"] = ["door_opened", "door_closed", "person_detected", "motion_detected"]
    elif "incident" in q or "suspicious" in q or "alarm" in q:
        filters["incident_only"] = True
    elif "sensor" in q or "device" in q or "battery" in q:
        filters["event_types"] = ["sensor_fault", "hardware_offline", "battery_critical"]

    return filters

def search_events_memory(
    db: Session,
    household_id: str,
    query_text: Optional[str] = None,
    event_types: Optional[list[str]] = None,
    location_ids: Optional[list[str]] = None,
    device_ids: Optional[list[str]] = None,
    severities: Optional[list[str]] = None,
    start_time: Optional[datetime.datetime] = None,
    end_time: Optional[datetime.datetime] = None,
    incident_only: bool = False,
    limit: int = 50,
    offset: int = 0
) -> list[Event]:
    """
    Searches the persistent event memory graph using structured filters and text tokens.
    """
    q = db.query(Event).filter(Event.household_id == household_id)

    # Apply natural language filters if provided
    if query_text:
        nl_filters = parse_natural_language_query(query_text)
        if "start_time" in nl_filters and not start_time:
            start_time = nl_filters["start_time"]
        if "end_time" in nl_filters and not end_time:
            end_time = nl_filters["end_time"]
        if "event_types" in nl_filters and not event_types:
            event_types = nl_filters["event_types"]
        if nl_filters.get("incident_only"):
            incident_only = True

    if event_types:
        q = q.filter(Event.event_type.in_(event_types))
    if location_ids:
        q = q.filter(Event.location_id.in_(location_ids))
    if device_ids:
        q = q.filter(Event.device_id.in_(device_ids))
    if severities:
        q = q.filter(Event.severity.in_(severities))
    if start_time:
        q = q.filter(Event.occurred_at >= start_time)
    if end_time:
        q = q.filter(Event.occurred_at <= end_time)

    if incident_only:
        # Join to incident events
        q = q.filter(Event.incident_links.any())

    events = q.order_by(Event.occurred_at.desc()).offset(offset).limit(limit).all()
    return events

def get_daily_replay_summary(db: Session, household_id: str, target_date: Optional[datetime.date] = None) -> DailySummaryResponse:
    """
    Generates a structured daily replay representation for a given date.
    Aggregates events into 24 hour buckets, extracts key event sequences,
    and provides a chronological timeline scrubber source.
    """
    if not target_date:
        target_date = datetime.datetime.now(datetime.timezone.utc).date()

    day_start = datetime.datetime.combine(target_date, datetime.time.min).replace(tzinfo=datetime.timezone.utc)
    day_end = datetime.datetime.combine(target_date, datetime.time.max).replace(tzinfo=datetime.timezone.utc)

    events = (
        db.query(Event)
        .filter(
            Event.household_id == household_id,
            Event.occurred_at >= day_start,
            Event.occurred_at <= day_end
        )
        .order_by(Event.occurred_at.asc())
        .all()
    )

    incidents = (
        db.query(Incident)
        .filter(
            Incident.household_id == household_id,
            Incident.created_at >= day_start,
            Incident.created_at <= day_end
        )
        .all()
    )

    sequences = (
        db.query(EventSequence)
        .filter(
            EventSequence.household_id == household_id,
            EventSequence.start_time >= day_start,
            EventSequence.start_time <= day_end
        )
        .order_by(EventSequence.start_time.asc())
        .all()
    )

    # 24-hour activity distribution
    hour_counts = [0] * 24
    for e in events:
        hr = e.occurred_at.hour
        if 0 <= hr < 24:
            hour_counts[hr] += 1

    activity_by_hour = [
        {"hour": h, "label": f"{h:02d}:00", "count": hour_counts[h]}
        for h in range(24)
    ]

    # Convert events to schema models
    key_events_schema = []
    for e in events[:30]:
        seq_id = e.sequence_memberships[0].event_sequence_id if e.sequence_memberships else None
        inc_id = e.incident_links[0].incident_id if e.incident_links else None
        payload = {}
        try:
            payload = json.loads(e.structured_payload_json) if e.structured_payload_json else {}
        except Exception:
            pass

        key_events_schema.append(
            EventSchema(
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
        )

    # Format brief summary
    delivery_count = sum(1 for e in events if "package" in e.event_type or "delivery" in e.event_type)
    door_count = sum(1 for e in events if "door" in e.event_type)
    briefing = (
        f"Daily summary for {target_date.strftime('%B %d, %Y')}: Logged {len(events)} physical events and "
        f"{len(sequences)} activity sequences. "
    )
    if delivery_count > 0:
        briefing += f"Recorded {delivery_count} delivery-related event(s). "
    if door_count > 0:
        briefing += f"Detected {door_count} door access transitions. "
    if len(incidents) > 0:
        briefing += f"Guardian flagged {len(incidents)} safety incident(s) requiring review."
    else:
        briefing += "Zero critical anomalies flagged by Guardian."

    seq_schemas = []
    for s in sequences:
        seq_schemas.append(
            EventSequenceSchema(
                id=s.id,
                title=s.title,
                summary=s.summary,
                start_time=s.start_time,
                end_time=s.end_time,
                correlation_method=s.correlation_method,
                confidence=s.confidence,
                status=s.status,
                event_count=len(s.members)
            )
        )

    return DailySummaryResponse(
        date=str(target_date),
        total_events=len(events),
        incidents_count=len(incidents),
        activity_by_hour=activity_by_hour,
        key_events=key_events_schema,
        sequences=seq_schemas,
        briefing=briefing
    )
