import datetime
import json
import uuid
from sqlalchemy.orm import Session
from app.models import Household, Location, Device, Event, EventSequence, EventSequenceMember, Incident, IncidentEvent, Prediction, Automation, Notification, AuditLog

def seed_database(db: Session):
    """Populates realistic seed fixtures for HOME//OS demo environment."""
    # Check if already seeded
    if db.query(Household).filter(Household.id == "hh_haven_01").first():
        return

    now = datetime.datetime.now(datetime.timezone.utc)
    
    # 1. Household
    hh = Household(
        id="hh_haven_01",
        name="Haven Obsidian Residence",
        timezone="America/Los_Angeles",
        configuration=json.dumps({"monitoring_mode": "Active Intelligence", "security_tier": "High Integrity"}),
        created_at=now - datetime.timedelta(days=30)
    )
    db.add(hh)
    db.commit()

    # 2. Locations (Floor plan zones)
    locations_data = [
        {"id": "loc_entrance", "name": "Front Entrance & Foyer", "type": "entrance", "floor": 1, "coords": {"x": 80, "y": 280, "width": 180, "height": 130}},
        {"id": "loc_living_room", "name": "Main Living Gallery", "type": "living_room", "floor": 1, "coords": {"x": 280, "y": 230, "width": 260, "height": 180}},
        {"id": "loc_kitchen", "name": "Chef's Kitchen", "type": "kitchen", "floor": 1, "coords": {"x": 560, "y": 230, "width": 200, "height": 180}},
        {"id": "loc_bedroom", "name": "Primary Suite", "type": "bedroom", "floor": 2, "coords": {"x": 80, "y": 70, "width": 240, "height": 140}},
        {"id": "loc_garage", "name": "Smart Garage & Workshop", "type": "perimeter", "floor": 1, "coords": {"x": 560, "y": 70, "width": 200, "height": 140}},
        {"id": "loc_patio", "name": "Perimeter Patio & Garden", "type": "perimeter", "floor": 1, "coords": {"x": 340, "y": 70, "width": 200, "height": 140}},
    ]

    for loc in locations_data:
        db.add(
            Location(
                id=loc["id"],
                household_id=hh.id,
                name=loc["name"],
                type=loc["type"],
                floor=loc["floor"],
                coordinates_json=json.dumps(loc["coords"])
            )
        )
    db.commit()

    # 3. Devices
    devices_data = [
        {"id": "dev_front_door_lock", "name": "Front Door Smart Deadbolt", "type": "smart_lock", "loc": "loc_entrance", "battery": 84, "status": "online"},
        {"id": "dev_entrance_cam", "name": "Entrance 4K Sentinel Camera", "type": "camera", "loc": "loc_entrance", "battery": None, "status": "online"},
        {"id": "dev_entrance_motion", "name": "Walkway Microwave Sensor", "type": "motion_sensor", "loc": "loc_entrance", "battery": 92, "status": "online"},
        {"id": "dev_living_motion", "name": "Living Gallery Ambient Sensor", "type": "motion_sensor", "loc": "loc_living_room", "battery": 76, "status": "online"},
        {"id": "dev_living_light", "name": "Architectural Cove Light", "type": "light", "loc": "loc_living_room", "battery": None, "status": "online"},
        {"id": "dev_kitchen_motion", "name": "Kitchen Presence Radar", "type": "motion_sensor", "loc": "loc_kitchen", "battery": 88, "status": "online"},
        {"id": "dev_kitchen_pantry_sensor", "name": "Pantry Magnetic Sensor", "type": "door_sensor", "loc": "loc_kitchen", "battery": 95, "status": "online"},
        {"id": "dev_bedroom_sensor", "name": "Primary Suite Sensor", "type": "environmental", "loc": "loc_bedroom", "battery": 82, "status": "online"},
        {"id": "dev_garage_sensor", "name": "Garage Door Transceiver", "type": "door_sensor", "loc": "loc_garage", "battery": 24, "status": "degraded"},
        {"id": "dev_patio_perimeter", "name": "Patio Optical Barrier", "type": "motion_sensor", "loc": "loc_patio", "battery": 91, "status": "online"},
    ]

    for dev in devices_data:
        db.add(
            Device(
                id=dev["id"],
                household_id=hh.id,
                location_id=dev["loc"],
                name=dev["name"],
                type=dev["type"],
                integration_source="simulated",
                connection_status=dev["status"],
                battery_level=dev["battery"],
                last_seen_at=now,
                metadata_json=json.dumps({"firmware": "2.4.1", "state": "on" if dev["type"] == "light" else "active"})
            )
        )
    db.commit()

    # 4. Automations
    automations_data = [
        {
            "id": "auto_evening_lighting",
            "name": "Evening Ingress Lighting",
            "description": "Automatically illuminate living room gallery when entrance motion is sensed during dark hours.",
            "trigger_type": "event_pattern",
            "trigger_cfg": {"event_type": "motion_detected", "location_id": "loc_entrance"},
            "cond_cfg": {"start_hour": 18, "end_hour": 23},
            "action_type": "toggle_light",
            "action_cfg": {"target_device_id": "dev_living_light"}
        },
        {
            "id": "auto_night_security",
            "name": "Restricted Hours Night Alert",
            "description": "High-priority notification if any exterior door opens between 11:00 PM and 5:00 AM.",
            "trigger_type": "event_pattern",
            "trigger_cfg": {"event_type": "door_opened", "location_id": "loc_entrance"},
            "cond_cfg": {"start_hour": 23, "end_hour": 5},
            "action_type": "notify_user",
            "action_cfg": {"priority": "urgent", "message": "Perimeter door opened during late night security window."}
        }
    ]

    for auto in automations_data:
        db.add(
            Automation(
                id=auto["id"],
                household_id=hh.id,
                name=auto["name"],
                description=auto["description"],
                trigger_type=auto["trigger_type"],
                trigger_config_json=json.dumps(auto["trigger_cfg"]),
                condition_config_json=json.dumps(auto["cond_cfg"]),
                action_type=auto["action_type"],
                action_config_json=json.dumps(auto["action_cfg"]),
                enabled=True,
                created_at=now - datetime.timedelta(days=10),
                last_executed_at=now - datetime.timedelta(hours=14)
            )
        )

    # 5. Historical Events (Spanning 3 days to establish patterns and memory)
    events_seed = [
        # 2 Days Ago - Delivery flow
        {"offset_hours": 52, "type": "motion_detected", "loc": "loc_entrance", "dev": "dev_entrance_motion", "sev": "info", "payload": {"zone": "walkway"}},
        {"offset_hours": 51.98, "type": "person_detected", "loc": "loc_entrance", "dev": "dev_entrance_cam", "sev": "info", "payload": {"courier": "USPS"}},
        {"offset_hours": 51.95, "type": "package_delivered", "loc": "loc_entrance", "dev": "dev_entrance_cam", "sev": "info", "payload": {"status": "left_at_door"}},
        {"offset_hours": 51.85, "type": "person_departed", "loc": "loc_entrance", "dev": "dev_entrance_motion", "sev": "info", "payload": {"direction": "street"}},
        {"offset_hours": 46.0, "type": "door_opened", "loc": "loc_entrance", "dev": "dev_front_door_lock", "sev": "info", "payload": {"auth": "homeowner_pin"}},
        {"offset_hours": 45.98, "type": "package_moved", "loc": "loc_entrance", "dev": "dev_front_door_lock", "sev": "info", "payload": {"action": "brought_inside"}},
        
        # 1 Day Ago - Normal Routine
        {"offset_hours": 29.0, "type": "motion_detected", "loc": "loc_bedroom", "dev": "dev_bedroom_sensor", "sev": "info", "payload": {"wake": True}},
        {"offset_hours": 28.5, "type": "motion_detected", "loc": "loc_kitchen", "dev": "dev_kitchen_motion", "sev": "info", "payload": {"morning": True}},
        {"offset_hours": 28.0, "type": "door_opened", "loc": "loc_kitchen", "dev": "dev_kitchen_pantry_sensor", "sev": "info", "payload": {"breakfast": True}},
        {"offset_hours": 27.2, "type": "door_opened", "loc": "loc_entrance", "dev": "dev_front_door_lock", "sev": "info", "payload": {"departure": "commute"}},
        {"offset_hours": 22.0, "type": "package_delivered", "loc": "loc_entrance", "dev": "dev_entrance_cam", "sev": "info", "payload": {"carrier": "Amazon Prime"}},
        {"offset_hours": 17.5, "type": "door_opened", "loc": "loc_entrance", "dev": "dev_front_door_lock", "sev": "info", "payload": {"ingress": "return"}},
        {"offset_hours": 17.48, "type": "motion_detected", "loc": "loc_living_room", "dev": "dev_living_motion", "sev": "info", "payload": {"zone": "living"}},
        
        # Today - Earlier activity
        {"offset_hours": 6.5, "type": "motion_detected", "loc": "loc_kitchen", "dev": "dev_kitchen_motion", "sev": "info", "payload": {"routine": "nominal"}},
        {"offset_hours": 4.0, "type": "motion_detected", "loc": "loc_living_room", "dev": "dev_living_motion", "sev": "info", "payload": {"occupant": "home_office"}},
        {"offset_hours": 2.2, "type": "package_delivered", "loc": "loc_entrance", "dev": "dev_entrance_cam", "sev": "info", "payload": {"carrier": "FedEx Express", "tracking_ref": "FX-8842"}},
        {"offset_hours": 2.15, "type": "door_opened", "loc": "loc_entrance", "dev": "dev_front_door_lock", "sev": "info", "payload": {"resident": "retrieved"}},
        {"offset_hours": 2.12, "type": "package_moved", "loc": "loc_entrance", "dev": "dev_front_door_lock", "sev": "info", "payload": {"status": "collected"}},
        {"offset_hours": 0.7, "type": "motion_detected", "loc": "loc_living_room", "dev": "dev_living_motion", "sev": "info", "payload": {"state": "active"}}
    ]

    created_events = []
    for es in events_seed:
        evt_time = now - datetime.timedelta(hours=es["offset_hours"])
        e = Event(
            id=f"evt_{uuid.uuid4().hex[:12]}",
            household_id=hh.id,
            location_id=es["loc"],
            device_id=es["dev"],
            event_type=es["type"],
            occurred_at=evt_time,
            received_at=evt_time,
            source="seed_pipeline",
            severity=es["sev"],
            structured_payload_json=json.dumps(es["payload"]),
            is_simulated=True
        )
        db.add(e)
        created_events.append(e)

    db.flush()

    # 6. Event Sequences
    seq1 = EventSequence(
        id=f"seq_{uuid.uuid4().hex[:12]}",
        household_id=hh.id,
        title="Midday Delivery Flow",
        summary="FedEx package delivered at front entrance and collected by resident within 5 minutes.",
        start_time=now - datetime.timedelta(hours=2.2),
        end_time=now - datetime.timedelta(hours=2.12),
        correlation_method="spatiotemporal",
        confidence=0.98,
        status="closed"
    )
    db.add(seq1)
    db.flush()

    for e in created_events[-4:-1]:
        db.add(EventSequenceMember(event_sequence_id=seq1.id, event_id=e.id))

    # 7. Past Resolved Incident (Historical credibility)
    inc_hist = Incident(
        id=f"inc_{uuid.uuid4().hex[:12]}",
        household_id=hh.id,
        location_id="loc_patio",
        title="Late Evening Patio Optical Breach",
        severity="medium",
        status="resolved",
        detection_rule="RESTRICTED_HOURS_ACCESS",
        evidence_summary="Patio optical beam briefly triggered at 11:42 PM; resolved as stray wildlife after camera check.",
        observed_facts_json=json.dumps([
            "Patio optical barrier registered 1.2s break at 11:42:15 PM.",
            "No subsequent exterior door access was attempted."
        ]),
        inferred_explanations_json=json.dumps([
            "Small garden animal crossing perimeter beam."
        ]),
        unknown_factors_json=json.dumps([
            "Animal species or exact weight."
        ]),
        recommended_action="Verified nominal; marked resolved.",
        created_at=now - datetime.timedelta(days=2, hours=3),
        acknowledged_at=now - datetime.timedelta(days=2, hours=2, minutes=50),
        resolved_at=now - datetime.timedelta(days=2, hours=2, minutes=40)
    )
    db.add(inc_hist)

    # 8. Qualified Predictions (Backed by real statistical samples)
    pred1 = Prediction(
        id=f"pred_{uuid.uuid4().hex[:12]}",
        household_id=hh.id,
        prediction_type="delivery_expectation",
        title="Typical Weekday Delivery Window",
        description="Couriers and packages commonly arrive between 11:30 AM and 2:30 PM on weekdays.",
        evidence="Observed in 6 of the last 8 recorded delivery events across weekdays.",
        sample_size=6,
        confidence=0.88,
        time_window="11:30 - 14:30 weekdays",
        status="active",
        generated_at=now - datetime.timedelta(hours=12)
    )
    pred2 = Prediction(
        id=f"pred_{uuid.uuid4().hex[:12]}",
        household_id=hh.id,
        prediction_type="routine_window",
        title="Evening Ingress Routine",
        description="Household movement and front door ingress typically clusters between 5:30 PM and 7:00 PM.",
        evidence="Validated across 7 verified entrance return cycles over the past 10 days.",
        sample_size=7,
        confidence=0.85,
        time_window="17:30 - 19:00 daily",
        status="active",
        generated_at=now - datetime.timedelta(hours=10)
    )
    db.add(pred1)
    db.add(pred2)

    # 9. Initial Notification
    notif1 = Notification(
        id=f"notif_{uuid.uuid4().hex[:12]}",
        household_id=hh.id,
        title="System Online: Obsidian Core Active",
        message="HOME//OS intelligence engine initialized in High Integrity monitoring mode.",
        priority="low",
        read=True,
        created_at=now - datetime.timedelta(hours=12)
    )
    db.add(notif1)

    # 10. Audit Log
    db.add(
        AuditLog(
            household_id=hh.id,
            actor="system",
            action="INITIALIZE_HOMEOS_CORE",
            target_type="household",
            target_id=hh.id,
            details_json=json.dumps({"firmware": "1.0.0", "mode": "Active Intelligence"}),
            created_at=now - datetime.timedelta(days=30)
        )
    )

    db.commit()
