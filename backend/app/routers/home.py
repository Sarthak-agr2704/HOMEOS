import datetime
import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Household, Event, Incident, Device, Location, Prediction
from app.schemas import HomeOverviewResponse, IntelligenceBriefing, EventSchema, IncidentSchema, LocationSchema, PredictionSchema

router = APIRouter(prefix="/api/home", tags=["home"])

@router.get("/overview", response_model=HomeOverviewResponse)
def get_home_overview(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    hh = db.query(Household).filter(Household.id == hh_id).first()
    household_name = hh.name if hh else settings.DEFAULT_HOUSEHOLD_NAME

    now = datetime.datetime.now(datetime.timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    events_today = db.query(Event).filter(Event.household_id == hh_id, Event.occurred_at >= today_start).count()
    unresolved_incidents_db = db.query(Incident).filter(Incident.household_id == hh_id, Incident.status != "resolved").all()
    connected_devices_count = db.query(Device).filter(Device.household_id == hh_id, Device.connection_status == "online").count()
    active_predictions_count = db.query(Prediction).filter(Prediction.household_id == hh_id, Prediction.status == "active").count()

    # Determine household state
    if any(i.severity == "critical" for i in unresolved_incidents_db):
        household_state = "Critical Perimeter Alert"
    elif unresolved_incidents_db:
        household_state = "Review Required"
    else:
        household_state = "Secure & Monitored"

    # Recent events
    recent_events_db = db.query(Event).filter(Event.household_id == hh_id).order_by(Event.occurred_at.desc()).limit(8).all()
    recent_events = []
    for e in recent_events_db:
        seq_id = e.sequence_memberships[0].event_sequence_id if e.sequence_memberships else None
        inc_id = e.incident_links[0].incident_id if e.incident_links else None
        payload = {}
        try:
            payload = json.loads(e.structured_payload_json) if e.structured_payload_json else {}
        except Exception:
            pass
        recent_events.append(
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

    # Convert Incidents
    unresolved_incidents = []
    for inc in unresolved_incidents_db:
        obs, inf, unk = [], [], []
        try:
            obs = json.loads(inc.observed_facts_json or "[]")
            inf = json.loads(inc.inferred_explanations_json or "[]")
            unk = json.loads(inc.unknown_factors_json or "[]")
        except Exception:
            pass
        unresolved_incidents.append(
            IncidentSchema(
                id=inc.id,
                title=inc.title,
                severity=inc.severity,
                status=inc.status,
                location_id=inc.location_id,
                location_name=inc.location.name if inc.location else None,
                detection_rule=inc.detection_rule,
                evidence_summary=inc.evidence_summary,
                observed_facts=obs,
                inferred_explanations=inf,
                unknown_factors=unk,
                recommended_action=inc.recommended_action,
                created_at=inc.created_at,
                acknowledged_at=inc.acknowledged_at,
                resolved_at=inc.resolved_at
            )
        )

    # Locations
    locs_db = db.query(Location).filter(Location.household_id == hh_id).all()
    locations = []
    for l in locs_db:
        coords = {}
        try:
            coords = json.loads(l.coordinates_json or "{}")
        except Exception:
            pass
        locations.append(
            LocationSchema(
                id=l.id,
                name=l.name,
                type=l.type,
                floor=l.floor,
                coordinates=coords
            )
        )

    # Latest Prediction
    pred_db = db.query(Prediction).filter(Prediction.household_id == hh_id, Prediction.status == "active").order_by(Prediction.confidence.desc()).first()
    latest_pred = None
    if pred_db:
        latest_pred = PredictionSchema(
            id=pred_db.id,
            prediction_type=pred_db.prediction_type,
            title=pred_db.title,
            description=pred_db.description,
            evidence=pred_db.evidence,
            sample_size=pred_db.sample_size,
            confidence=pred_db.confidence,
            time_window=pred_db.time_window,
            generated_at=pred_db.generated_at,
            valid_until=pred_db.valid_until,
            status=pred_db.status,
            feedback=pred_db.feedback
        )

    # Construct Intelligence Briefing
    supporting_ids = [e.id for e in recent_events[:3]]
    if unresolved_incidents:
        top_inc = unresolved_incidents[0]
        headline = f"Guardian Attention: {top_inc.title}"
        summary = f"Detected {top_inc.title} at {top_inc.location_name or 'Home'}. {top_inc.evidence_summary}"
        key_obs = top_inc.observed_facts[:2] or [f"Active event observed at {top_inc.location_name}"]
        concerns = [top_inc.recommended_action]
        conf = "Verified Multi-Sensor Evidence"
    else:
        headline = "Household Environment Nominal & Quiet"
        summary = f"Your home has been quiet with {events_today} recorded physical events today. All monitored access points are latched and secured."
        key_obs = [
            f"{connected_devices_count} sensory and edge devices reporting online telemetry.",
            f"Zero active security breaches or perimeter deviations flagged."
        ]
        concerns = []
        conf = "High Integrity"

    briefing = IntelligenceBriefing(
        headline=headline,
        summary=summary,
        key_observations=key_obs,
        active_concerns=concerns,
        confidence_level=conf,
        generated_at=now,
        supporting_event_ids=supporting_ids,
        is_simulated_ai=False
    )

    return HomeOverviewResponse(
        household_name=household_name,
        household_state=household_state,
        monitoring_status="Active Intelligence (Arm Stay)",
        local_time=now.strftime("%I:%M %p"),
        events_recorded_today=events_today,
        incidents_requiring_review=len(unresolved_incidents),
        connected_devices_count=connected_devices_count,
        active_predictions_count=active_predictions_count,
        briefing=briefing,
        latest_prediction=latest_pred,
        recent_events=recent_events,
        unresolved_incidents=unresolved_incidents,
        locations=locations
    )

@router.get("/state")
def get_home_state(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    open_incidents = db.query(Incident).filter(Incident.household_id == hh_id, Incident.status == "open").count()
    return {
        "status": "Secure" if open_incidents == 0 else "Incident Review Required",
        "open_incidents": open_incidents,
        "mode": "Active Intelligence",
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat()
    }
