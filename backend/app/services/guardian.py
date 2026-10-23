import datetime
import uuid
import json
from typing import Optional
from sqlalchemy.orm import Session
from app.models import Event, Incident, IncidentEvent, Notification, Location, Device

def evaluate_guardian_rules(db: Session, event: Event) -> Optional[Incident]:
    """
    Evaluates incoming events against deterministic safety rules.
    Enforces transparent 4-part AI explainability:
    OBSERVED -> INFERRED -> UNKNOWN -> RECOMMENDED
    """
    
    # -------------------------------------------------------------------------
    # RULE 1: Unusual Entrance Recurrence (Rapid entrance return / loitering)
    # -------------------------------------------------------------------------
    if event.event_type in ("person_detected", "motion_detected", "door_opened") and event.location and event.location.type == "entrance":
        ten_mins_ago = event.occurred_at - datetime.timedelta(minutes=10)
        recent_entrance_events = (
            db.query(Event)
            .filter(
                Event.household_id == event.household_id,
                Event.location_id == event.location_id,
                Event.occurred_at >= ten_mins_ago,
                Event.occurred_at <= event.occurred_at,
                Event.event_type.in_(["person_detected", "motion_detected", "door_opened", "visitor_arrived"])
            )
            .order_by(Event.occurred_at.asc())
            .all()
        )
        
        # Check if there are multiple occurrences within the 10 min window
        if len(recent_entrance_events) >= 3:
            # Check if there is already an open incident for this in last 15 mins to avoid duplication
            fifteen_mins_ago = event.occurred_at - datetime.timedelta(minutes=15)
            existing = (
                db.query(Incident)
                .filter(
                    Incident.household_id == event.household_id,
                    Incident.detection_rule == "UNUSUAL_ENTRANCE_RECURRENCE",
                    Incident.created_at >= fifteen_mins_ago,
                    Incident.status != "resolved"
                )
                .first()
            )
            if not existing:
                incident_id = f"inc_{uuid.uuid4().hex[:12]}"
                timestamps_str = ", ".join([e.occurred_at.strftime("%H:%M:%S") for e in recent_entrance_events])
                
                observed = [
                    f"{len(recent_entrance_events)} physical presence detections recorded at {event.location.name} within a 10-minute window.",
                    f"Detections occurred at timestamps: {timestamps_str}.",
                    f"Triggering hardware: {event.device.name if event.device else 'Entrance sensor array'}."
                ]
                inferred = [
                    "Repeated ingress attempt, unexpected visitor pacing, or delivery courier awaiting signature.",
                    "No authorized keycode entry was authenticated during this sequence."
                ]
                unknown = [
                    "Identity of individual(s) present.",
                    "Whether visitor was invited or expected by a household member.",
                    "Visual clothing/vehicle indicators (unless verified via manual camera inspection)."
                ]
                recommended = "Review live front entrance camera feed or speak via two-way intercom before unlocking."

                incident = Incident(
                    id=incident_id,
                    household_id=event.household_id,
                    location_id=event.location_id,
                    title="Repeated Unscheduled Entrance Activity",
                    severity="high",
                    status="open",
                    detection_rule="UNUSUAL_ENTRANCE_RECURRENCE",
                    evidence_summary=f"Detected {len(recent_entrance_events)} consecutive entrance detections within 10 minutes at {event.location.name}.",
                    observed_facts_json=json.dumps(observed),
                    inferred_explanations_json=json.dumps(inferred),
                    unknown_factors_json=json.dumps(unknown),
                    recommended_action=recommended,
                    created_at=event.occurred_at
                )
                db.add(incident)
                db.flush()

                # Link all contributing events
                for e in recent_entrance_events:
                    link = IncidentEvent(incident_id=incident.id, event_id=e.id)
                    db.add(link)

                # Send Notification
                notif = Notification(
                    id=f"notif_{uuid.uuid4().hex[:12]}",
                    household_id=event.household_id,
                    title="Guardian Alert: Repeated Entrance Activity",
                    message=f"Multiple arrivals observed at {event.location.name} in under 10 minutes.",
                    priority="high",
                    related_incident_id=incident.id,
                    related_event_id=event.id,
                    created_at=event.occurred_at
                )
                db.add(notif)
                db.commit()
                return incident

    # -------------------------------------------------------------------------
    # RULE 2: Restricted Hours Access (Late night door opening)
    # -------------------------------------------------------------------------
    if event.event_type in ("door_opened", "window_opened") and (event.occurred_at.hour >= 23 or event.occurred_at.hour < 5):
        incident_id = f"inc_{uuid.uuid4().hex[:12]}"
        loc_name = event.location.name if event.location else "Exterior Access Point"
        time_str = event.occurred_at.strftime("%I:%M %p")

        observed = [
            f"Access point '{loc_name}' was opened at {time_str} during configured nighttime restricted hours (11:00 PM - 5:00 AM).",
            f"Event registered by sensor: {event.device.name if event.device else 'Door Sensor'}."
        ]
        inferred = [
            "Household resident leaving or arriving late.",
            "Potential unauthorized perimeter breach or door left ajar."
        ]
        unknown = [
            "Identity of person operating the door.",
            "Whether door was subsequently latched and locked."
        ]
        recommended = "Check door status in Devices and verify that perimeter is secured."

        incident = Incident(
            id=incident_id,
            household_id=event.household_id,
            location_id=event.location_id,
            title=f"Night Access Detected: {loc_name}",
            severity="critical",
            status="open",
            detection_rule="RESTRICTED_HOURS_ACCESS",
            evidence_summary=f"Door opened at {time_str} during restricted nighttime hours at {loc_name}.",
            observed_facts_json=json.dumps(observed),
            inferred_explanations_json=json.dumps(inferred),
            unknown_factors_json=json.dumps(unknown),
            recommended_action=recommended,
            created_at=event.occurred_at
        )
        db.add(incident)
        db.flush()
        db.add(IncidentEvent(incident_id=incident.id, event_id=event.id))

        notif = Notification(
            id=f"notif_{uuid.uuid4().hex[:12]}",
            household_id=event.household_id,
            title="Guardian Alert: Night Access Detected",
            message=f"{loc_name} opened at {time_str}.",
            priority="urgent",
            related_incident_id=incident.id,
            related_event_id=event.id,
            created_at=event.occurred_at
        )
        db.add(notif)
        db.commit()
        return incident

    # -------------------------------------------------------------------------
    # RULE 3: Repeated Sensor Hardware Fault
    # -------------------------------------------------------------------------
    if event.event_type in ("sensor_fault", "hardware_offline", "battery_critical"):
        thirty_mins_ago = event.occurred_at - datetime.timedelta(minutes=30)
        recent_faults = (
            db.query(Event)
            .filter(
                Event.household_id == event.household_id,
                Event.device_id == event.device_id,
                Event.event_type.in_(["sensor_fault", "hardware_offline", "battery_critical"]),
                Event.occurred_at >= thirty_mins_ago
            )
            .all()
        )
        if len(recent_faults) >= 2:
            dev_name = event.device.name if event.device else "Telemetry Sensor"
            incident_id = f"inc_{uuid.uuid4().hex[:12]}"

            observed = [
                f"{len(recent_faults)} recurring telemetry faults emitted by {dev_name} within 30 minutes.",
                f"Most recent fault payload: {event.structured_payload_json}."
            ]
            inferred = [
                "Transient radio frequency interference, battery depletion, or degraded physical hardware sensor.",
                "Zone monitoring may be compromised until sensor connectivity stabilizes."
            ]
            unknown = [
                "Physical line-of-sight battery voltage or physical tamper state."
            ]
            recommended = "Inspect sensor physical battery, verify RF bridge connection, or run diagnostics in Devices."

            incident = Incident(
                id=incident_id,
                household_id=event.household_id,
                location_id=event.location_id,
                title=f"Telemetry Degraded: {dev_name}",
                severity="medium",
                status="open",
                detection_rule="REPEATED_SENSOR_FAULT",
                evidence_summary=f"Device {dev_name} has emitted {len(recent_faults)} faults in the last 30 minutes.",
                observed_facts_json=json.dumps(observed),
                inferred_explanations_json=json.dumps(inferred),
                unknown_factors_json=json.dumps(unknown),
                recommended_action=recommended,
                created_at=event.occurred_at
            )
            db.add(incident)
            db.flush()
            for f in recent_faults:
                db.add(IncidentEvent(incident_id=incident.id, event_id=f.id))
            
            notif = Notification(
                id=f"notif_{uuid.uuid4().hex[:12]}",
                household_id=event.household_id,
                title="Device Warning: Sensor Degraded",
                message=f"{dev_name} reported recurring faults.",
                priority="medium",
                related_incident_id=incident.id,
                created_at=event.occurred_at
            )
            db.add(notif)
            db.commit()
            return incident

    return None
