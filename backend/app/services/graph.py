import json
from typing import Optional
from sqlalchemy.orm import Session
from app.models import Household, Location, Device, Event, EventSequence, EventSequenceMember, Incident, IncidentEvent, Prediction
from app.schemas import GraphNode, GraphEdge, GraphResponse

def get_home_intelligence_graph(
    db: Session,
    household_id: str,
    entity_types: Optional[list[str]] = None,
    limit_events: int = 25
) -> GraphResponse:
    """
    Builds the connected Home Intelligence Graph from persistent records.
    Graph represents:
    - Locations (Spatial zones)
    - Devices (Sensory nodes)
    - Events (Observed physical transitions)
    - Sequences (Correlated activity flows)
    - Incidents (Guardian evaluations)
    - Predictions (Learned patterns)
    """
    nodes: list[GraphNode] = []
    edges: list[GraphEdge] = []
    allowed_types = set(entity_types) if entity_types else None

    # 1. Household Central Node
    hh = db.query(Household).filter(Household.id == household_id).first()
    if hh and (allowed_types is None or "household" in allowed_types):
        nodes.append(
            GraphNode(
                id=hh.id,
                label=hh.name,
                type="household",
                sub_label="Intelligence Core",
                status="online",
                metadata={"timezone": hh.timezone}
            )
        )

    # 2. Location Nodes
    locations = db.query(Location).filter(Location.household_id == household_id).all()
    loc_ids = set()
    for loc in locations:
        loc_ids.add(loc.id)
        if allowed_types is None or "location" in allowed_types:
            nodes.append(
                GraphNode(
                    id=loc.id,
                    label=loc.name,
                    type="location",
                    sub_label=f"Floor {loc.floor} • {loc.type.title()}",
                    status="active",
                    metadata={"type": loc.type, "floor": loc.floor}
                )
            )
            # Edge: Location -> Household
            if hh and (allowed_types is None or ("household" in allowed_types and "location" in allowed_types)):
                edges.append(
                    GraphEdge(
                        id=f"e_{loc.id}_{hh.id}",
                        source=loc.id,
                        target=hh.id,
                        relation="PART_OF",
                        label="belongs to"
                    )
                )

    # 3. Device Nodes
    devices = db.query(Device).filter(Device.household_id == household_id).all()
    for dev in devices:
        if allowed_types is None or "device" in allowed_types:
            nodes.append(
                GraphNode(
                    id=dev.id,
                    label=dev.name,
                    type="device",
                    sub_label=f"{dev.type.replace('_', ' ').title()} • {dev.connection_status.upper()}",
                    status=dev.connection_status,
                    metadata={
                        "battery": dev.battery_level,
                        "type": dev.type,
                        "integration": dev.integration_source
                    }
                )
            )
            # Edge: Device -> Location
            if dev.location_id and (allowed_types is None or ("device" in allowed_types and "location" in allowed_types)):
                edges.append(
                    GraphEdge(
                        id=f"e_{dev.id}_{dev.location_id}",
                        source=dev.id,
                        target=dev.location_id,
                        relation="LOCATED_IN",
                        label="monitors"
                    )
                )

    # 4. Recent Events
    events = (
        db.query(Event)
        .filter(Event.household_id == household_id)
        .order_by(Event.occurred_at.desc())
        .limit(limit_events)
        .all()
    )
    for ev in events:
        if allowed_types is None or "event" in allowed_types:
            nodes.append(
                GraphNode(
                    id=ev.id,
                    label=ev.event_type.replace("_", " ").title(),
                    type="event",
                    sub_label=ev.occurred_at.strftime("%I:%M:%S %p"),
                    status=ev.severity,
                    metadata={
                        "severity": ev.severity,
                        "occurred_at": str(ev.occurred_at),
                        "source": ev.source
                    }
                )
            )
            # Edge: Event -> Device
            if ev.device_id and (allowed_types is None or ("event" in allowed_types and "device" in allowed_types)):
                edges.append(
                    GraphEdge(
                        id=f"e_{ev.id}_{ev.device_id}",
                        source=ev.id,
                        target=ev.device_id,
                        relation="GENERATED_BY",
                        label="emitted by"
                    )
                )
            # Edge: Event -> Location
            elif ev.location_id and (allowed_types is None or ("event" in allowed_types and "location" in allowed_types)):
                edges.append(
                    GraphEdge(
                        id=f"e_{ev.id}_{ev.location_id}",
                        source=ev.id,
                        target=ev.location_id,
                        relation="OCCURRED_IN",
                        label="occurred in"
                    )
                )

    # 5. Incidents
    incidents = (
        db.query(Incident)
        .filter(Incident.household_id == household_id)
        .order_by(Incident.created_at.desc())
        .limit(10)
        .all()
    )
    for inc in incidents:
        if allowed_types is None or "incident" in allowed_types:
            nodes.append(
                GraphNode(
                    id=inc.id,
                    label=inc.title,
                    type="incident",
                    sub_label=f"Guardian {inc.severity.upper()} • {inc.status.upper()}",
                    status=inc.status,
                    metadata={
                        "severity": inc.severity,
                        "rule": inc.detection_rule,
                        "status": inc.status
                    }
                )
            )
            # Edge: Incident -> Location
            if inc.location_id and (allowed_types is None or ("incident" in allowed_types and "location" in allowed_types)):
                edges.append(
                    GraphEdge(
                        id=f"e_{inc.id}_{inc.location_id}",
                        source=inc.id,
                        target=inc.location_id,
                        relation="OCCURRED_IN",
                        label="flagged at"
                    )
                )
            # Edge: Incident -> Contributing Events
            for ie in inc.incident_events:
                if allowed_types is None or ("incident" in allowed_types and "event" in allowed_types):
                    edges.append(
                        GraphEdge(
                            id=f"e_{inc.id}_{ie.event_id}",
                            source=inc.id,
                            target=ie.event_id,
                            relation="TRIGGERED_BY",
                            label="evidence"
                        )
                    )

    # 6. Active Sequences
    sequences = (
        db.query(EventSequence)
        .filter(EventSequence.household_id == household_id)
        .order_by(EventSequence.start_time.desc())
        .limit(8)
        .all()
    )
    for seq in sequences:
        if allowed_types is None or "sequence" in allowed_types:
            nodes.append(
                GraphNode(
                    id=seq.id,
                    label=seq.title,
                    type="sequence",
                    sub_label=f"Correlated {len(seq.members)} events",
                    status=seq.status,
                    metadata={"confidence": seq.confidence, "method": seq.correlation_method}
                )
            )
            # Edge: Sequence -> Events
            for m in seq.members:
                if allowed_types is None or ("sequence" in allowed_types and "event" in allowed_types):
                    edges.append(
                        GraphEdge(
                            id=f"e_{seq.id}_{m.event_id}",
                            source=seq.id,
                            target=m.event_id,
                            relation="CONTAINS",
                            label="member event"
                        )
                    )

    # 7. Predictions
    predictions = (
        db.query(Prediction)
        .filter(Prediction.household_id == household_id)
        .limit(5)
        .all()
    )
    for pred in predictions:
        if allowed_types is None or "prediction" in allowed_types:
            nodes.append(
                GraphNode(
                    id=pred.id,
                    label=pred.title,
                    type="prediction",
                    sub_label=f"{int(pred.confidence * 100)}% Confidence • N={pred.sample_size}",
                    status=pred.status,
                    metadata={"sample_size": pred.sample_size, "confidence": pred.confidence}
                )
            )
            if hh and (allowed_types is None or ("prediction" in allowed_types and "household" in allowed_types)):
                edges.append(
                    GraphEdge(
                        id=f"e_{pred.id}_{hh.id}",
                        source=pred.id,
                        target=hh.id,
                        relation="DERIVED_FOR",
                        label="predicts"
                    )
                )

    return GraphResponse(nodes=nodes, edges=edges)
