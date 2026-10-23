import datetime
import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Incident, IncidentEvent, Event, AuditLog
from app.schemas import IncidentSchema, IncidentActionRequest, EventSchema

router = APIRouter(prefix="/api/incidents", tags=["incidents"])

def serialize_incident(inc: Incident) -> IncidentSchema:
    obs, inf, unk = [], [], []
    try:
        obs = json.loads(inc.observed_facts_json or "[]")
        inf = json.loads(inc.inferred_explanations_json or "[]")
        unk = json.loads(inc.unknown_factors_json or "[]")
    except Exception:
        pass

    triggering_evts = []
    for ie in inc.incident_events:
        e = ie.event
        if e:
            payload = {}
            try:
                payload = json.loads(e.structured_payload_json) if e.structured_payload_json else {}
            except Exception:
                pass
            triggering_evts.append(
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
                    incident_id=inc.id
                )
            )

    return IncidentSchema(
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
        resolved_at=inc.resolved_at,
        triggering_events=triggering_evts
    )

@router.get("", response_model=list[IncidentSchema])
def list_incidents(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    db: Session = Depends(get_db)
):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    q = db.query(Incident).filter(Incident.household_id == hh_id)
    if status:
        q = q.filter(Incident.status == status)
    if severity:
        q = q.filter(Incident.severity == severity)

    incidents = q.order_by(Incident.created_at.desc()).all()
    return [serialize_incident(inc) for inc in incidents]

@router.get("/{incident_id}", response_model=IncidentSchema)
def get_incident(incident_id: str, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    inc = db.query(Incident).filter(Incident.id == incident_id, Incident.household_id == hh_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return serialize_incident(inc)

@router.post("/{incident_id}/acknowledge", response_model=IncidentSchema)
def acknowledge_incident(incident_id: str, req: Optional[IncidentActionRequest] = None, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    inc = db.query(Incident).filter(Incident.id == incident_id, Incident.household_id == hh_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    now = datetime.datetime.now(datetime.timezone.utc)
    inc.status = "acknowledged"
    inc.acknowledged_at = now

    audit = AuditLog(
        household_id=hh_id,
        actor="homeowner",
        action="ACKNOWLEDGE_INCIDENT",
        target_type="incident",
        target_id=inc.id,
        details_json=json.dumps({"note": req.note if req else "Acknowledged via Guardian UI"}),
        created_at=now
    )
    db.add(audit)
    db.commit()
    db.refresh(inc)
    return serialize_incident(inc)

@router.post("/{incident_id}/resolve", response_model=IncidentSchema)
def resolve_incident(incident_id: str, req: Optional[IncidentActionRequest] = None, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    inc = db.query(Incident).filter(Incident.id == incident_id, Incident.household_id == hh_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    now = datetime.datetime.now(datetime.timezone.utc)
    inc.status = "resolved"
    inc.resolved_at = now

    audit = AuditLog(
        household_id=hh_id,
        actor="homeowner",
        action="RESOLVE_INCIDENT",
        target_type="incident",
        target_id=inc.id,
        details_json=json.dumps({"note": req.note if req else "Resolved via Guardian UI"}),
        created_at=now
    )
    db.add(audit)
    db.commit()
    db.refresh(inc)
    return serialize_incident(inc)
