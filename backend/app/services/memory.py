import datetime
import json
import math
import re
from collections import Counter
from typing import Optional, Any
from sqlalchemy.orm import Session
from app.models import Event, EventSequence, Incident
from app.schemas import EventSchema, EventSequenceSchema, DailySummaryResponse


# -----------------------------------------------------------------------------
# Hybrid Semantic + Structured Retrieval Helpers
# (Local token/bigram cosine similarity fallback; zero paid deps required)
# -----------------------------------------------------------------------------

_STOPWORDS = {
    "the", "a", "an", "is", "are", "was", "were", "what", "when", "where",
    "did", "do", "does", "my", "me", "to", "in", "on", "at", "of", "for",
    "and", "or", "it", "this", "that", "there", "any", "all", "show", "find",
}


def _tokenize_for_similarity(text: str) -> list[str]:
    cleaned = re.sub(r"[^a-z0-9\s]", " ", text.lower())
    tokens = [t for t in cleaned.split() if len(t) > 1 and t not in _STOPWORDS]
    bigrams = [f"{tokens[i]}_{tokens[i+1]}" for i in range(len(tokens) - 1)]
    return tokens + bigrams


def _cosine_similarity(tokens_a: list[str], tokens_b: list[str]) -> float:
    if not tokens_a or not tokens_b:
        return 0.0
    ca, cb = Counter(tokens_a), Counter(tokens_b)
    shared = set(ca.keys()) & set(cb.keys())
    if not shared:
        return 0.0
    dot = sum(ca[k] * cb[k] for k in shared)
    norm_a = math.sqrt(sum(v * v for v in ca.values()))
    norm_b = math.sqrt(sum(v * v for v in cb.values()))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


def build_event_document(event: Event) -> str:
    """Constructs a safe, searchable representation of a household event."""
    parts = [
        event.event_type.replace("_", " "),
        event.location.name if event.location else "",
        event.device.name if event.device else "",
        event.severity,
        event.source,
        event.occurred_at.strftime("%Y-%m-%d %H:%M %A"),
    ]
    if event.is_simulated:
        parts.append("simulated")
    return " ".join(p for p in parts if p)


def parse_natural_language_query(query: str) -> dict[str, Any]:
    """
    Extracts structured temporal, event-type, and incident constraints from
    natural-language queries BEFORE hybrid similarity ranking.
    """
    filters: dict[str, Any] = {}
    q = query.lower()
    now = datetime.datetime.now(datetime.timezone.utc)

    # Date range parsing
    if "yesterday" in q:
        yesterday_start = (now - datetime.timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
        filters["start_time"] = yesterday_start
        filters["end_time"] = yesterday_start + datetime.timedelta(days=1)
    elif "today" in q:
        filters["start_time"] = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif "this week" in q:
        filters["start_time"] = now - datetime.timedelta(days=7)

    # Specific time-of-day window (e.g., "between 7 pm and 9 pm")
    time_match = re.search(
        r"between\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s+and\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?",
        q,
    )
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

    # Event categories
    if "package" in q or "delivery" in q or "parcel" in q:
        filters["event_types"] = ["package_delivered", "package_moved", "delivery_arrived"]
    elif "door" in q or "entry" in q or "entrance" in q:
        filters["event_types"] = ["door_opened", "door_closed", "person_detected", "motion_detected"]
    elif "incident" in q or "suspicious" in q or "alarm" in q or "unusual" in q:
        filters["incident_only"] = True
    elif "sensor" in q or "device" in q or "battery" in q or "stopped responding" in q:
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
    offset: int = 0,
) -> list[Event]:
    """
    Hybrid retrieval over persistent event memory:
    1. Strictly apply explicit temporal, location, device, and severity filters first.
    2. Rank candidates using local token/bigram cosine similarity + recency boost.
    """
    q = db.query(Event).filter(Event.household_id == household_id)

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
        q = q.filter(Event.incident_links.any())

    if not query_text:
        return q.order_by(Event.occurred_at.desc()).offset(offset).limit(limit).all()

    candidates = q.order_by(Event.occurred_at.desc()).limit(max(200, limit * 4)).all()
    query_tokens = _tokenize_for_similarity(query_text)
    if not query_tokens:
        return candidates[offset : offset + limit]

    scored: list[tuple[float, Event]] = []
    for idx, evt in enumerate(candidates):
        doc_tokens = _tokenize_for_similarity(build_event_document(evt))
        sim = _cosine_similarity(query_tokens, doc_tokens)
        recency_boost = 0.15 / (1.0 + idx * 0.1)
        scored.append((sim + recency_boost, evt))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [evt for _, evt in scored[offset : offset + limit]]


def get_daily_replay_summary(
    db: Session,
    household_id: str,
    target_date: Optional[datetime.date] = None,
) -> DailySummaryResponse:
    if not target_date:
        target_date = datetime.datetime.now(datetime.timezone.utc).date()

    day_start = datetime.datetime.combine(target_date, datetime.time.min).replace(tzinfo=datetime.timezone.utc)
    day_end = datetime.datetime.combine(target_date, datetime.time.max).replace(tzinfo=datetime.timezone.utc)

    events = (
        db.query(Event)
        .filter(Event.household_id == household_id, Event.occurred_at >= day_start, Event.occurred_at <= day_end)
        .order_by(Event.occurred_at.asc())
        .all()
    )

    incidents = (
        db.query(Incident)
        .filter(Incident.household_id == household_id, Incident.created_at >= day_start, Incident.created_at <= day_end)
        .all()
    )

    sequences = (
        db.query(EventSequence)
        .filter(EventSequence.household_id == household_id, EventSequence.start_time >= day_start, EventSequence.start_time <= day_end)
        .order_by(EventSequence.start_time.asc())
        .all()
    )

    hour_counts = [0] * 24
    for e in events:
        if 0 <= e.occurred_at.hour < 24:
            hour_counts[e.occurred_at.hour] += 1

    activity_by_hour = [{"hour": h, "label": f"{h:02d}:00", "count": hour_counts[h]} for h in range(24)]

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
                incident_id=inc_id,
            )
        )

    delivery_count = sum(1 for e in events if "package" in e.event_type or "delivery" in e.event_type)
    door_count = sum(1 for e in events if "door" in e.event_type)
    briefing = (
        f"Daily summary for {target_date.strftime('%B %d, %Y')}: Logged {len(events)} physical event(s) and "
        f"{len(sequences)} activity sequence(s). "
    )
    if delivery_count > 0:
        briefing += f"Recorded {delivery_count} delivery-related event(s). "
    if door_count > 0:
        briefing += f"Detected {door_count} door transition(s). "
    if len(incidents) > 0:
        briefing += f"Guardian flagged {len(incidents)} incident(s) requiring review."
    else:
        briefing += "No incidents flagged by Guardian for connected sensors."

    seq_schemas = [
        EventSequenceSchema(
            id=s.id,
            title=s.title,
            summary=s.summary,
            start_time=s.start_time,
            end_time=s.end_time,
            correlation_method=s.correlation_method,
            confidence=s.confidence,
            status=s.status,
            event_count=len(s.members),
        )
        for s in sequences
    ]

    return DailySummaryResponse(
        date=str(target_date),
        total_events=len(events),
        incidents_count=len(incidents),
        activity_by_hour=activity_by_hour,
        key_events=key_events_schema,
        sequences=seq_schemas,
        briefing=briefing,
    )
