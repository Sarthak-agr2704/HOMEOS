import datetime
from typing import Optional, Any
from pydantic import BaseModel, Field, ConfigDict

# Base Models
class LocationSchema(BaseModel):
    id: str
    name: str
    type: str
    floor: int
    coordinates: Optional[dict[str, Any]] = None

    model_config = ConfigDict(from_attributes=True)

class DeviceSchema(BaseModel):
    id: str
    name: str
    type: str
    location_id: Optional[str] = None
    location_name: Optional[str] = None
    integration_source: str
    connection_status: str
    battery_level: Optional[int] = None
    last_seen_at: datetime.datetime
    metadata: Optional[dict[str, Any]] = None

    model_config = ConfigDict(from_attributes=True)

# Event Schemas
class EventCreate(BaseModel):
    event_type: str
    device_id: Optional[str] = None
    location_id: Optional[str] = None
    severity: str = "info"
    source: str = "simulator"
    structured_payload: Optional[dict[str, Any]] = None
    occurred_at: Optional[datetime.datetime] = None
    is_simulated: bool = True

class EventSchema(BaseModel):
    id: str
    event_type: str
    device_id: Optional[str] = None
    device_name: Optional[str] = None
    location_id: Optional[str] = None
    location_name: Optional[str] = None
    occurred_at: datetime.datetime
    received_at: datetime.datetime
    source: str
    severity: str
    structured_payload: dict[str, Any] = Field(default_factory=dict)
    is_simulated: bool
    sequence_id: Optional[str] = None
    incident_id: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class EventDetailSchema(EventSchema):
    related_events: list[EventSchema] = Field(default_factory=list)
    previous_event: Optional[EventSchema] = None
    next_event: Optional[EventSchema] = None
    ai_explanation: Optional[str] = None

class EventSearchRequest(BaseModel):
    query: Optional[str] = None
    event_types: Optional[list[str]] = None
    location_ids: Optional[list[str]] = None
    device_ids: Optional[list[str]] = None
    severities: Optional[list[str]] = None
    start_time: Optional[datetime.datetime] = None
    end_time: Optional[datetime.datetime] = None
    incident_only: Optional[bool] = False
    limit: int = 50
    offset: int = 0

# Incident Schemas
class IncidentSchema(BaseModel):
    id: str
    title: str
    severity: str # low, medium, high, critical
    status: str # open, acknowledged, resolved
    location_id: Optional[str] = None
    location_name: Optional[str] = None
    detection_rule: str
    evidence_summary: str
    observed_facts: list[str] = Field(default_factory=list)
    inferred_explanations: list[str] = Field(default_factory=list)
    unknown_factors: list[str] = Field(default_factory=list)
    recommended_action: str
    created_at: datetime.datetime
    acknowledged_at: Optional[datetime.datetime] = None
    resolved_at: Optional[datetime.datetime] = None
    triggering_events: list[EventSchema] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)

class IncidentActionRequest(BaseModel):
    action: str # "acknowledge" or "resolve"
    note: Optional[str] = None

# Sequence Schemas
class EventSequenceSchema(BaseModel):
    id: str
    title: str
    summary: Optional[str] = None
    start_time: datetime.datetime
    end_time: Optional[datetime.datetime] = None
    correlation_method: str
    confidence: float
    status: str
    event_count: int = 0
    events: list[EventSchema] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)

# Prediction Schemas
class PredictionSchema(BaseModel):
    id: str
    prediction_type: str
    title: str
    description: str
    evidence: str
    sample_size: int
    confidence: float
    time_window: Optional[str] = None
    generated_at: datetime.datetime
    valid_until: Optional[datetime.datetime] = None
    status: str
    feedback: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class PredictionFeedbackRequest(BaseModel):
    feedback: str # "useful", "incorrect", "dismissed"

# Home Overview & Intelligence Briefing
class IntelligenceBriefing(BaseModel):
    headline: str
    summary: str
    key_observations: list[str]
    active_concerns: list[str]
    confidence_level: str
    generated_at: datetime.datetime
    supporting_event_ids: list[str] = Field(default_factory=list)
    is_simulated_ai: bool = False

class HomeOverviewResponse(BaseModel):
    household_name: str
    household_state: str # "Secure & Quiet", "Unusual Activity Detected", "Monitoring Active"
    monitoring_status: str # "Arm Stay", "Arm Away", "Active Intelligence"
    local_time: str
    events_recorded_today: int
    incidents_requiring_review: int
    connected_devices_count: int
    active_predictions_count: int
    briefing: IntelligenceBriefing
    latest_prediction: Optional[PredictionSchema] = None
    recent_events: list[EventSchema] = Field(default_factory=list)
    unresolved_incidents: list[IncidentSchema] = Field(default_factory=list)
    locations: list[LocationSchema] = Field(default_factory=list)

# Graph Schemas
class GraphNode(BaseModel):
    id: str
    label: str
    type: str # household, location, device, event, sequence, incident, prediction
    sub_label: Optional[str] = None
    status: Optional[str] = None
    metadata: dict[str, Any] = Field(default_factory=dict)

class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    relation: str # LOCATED_IN, GENERATED_BY, PART_OF, TRIGGERED, DERIVED_FROM, RESOLVED_BY
    label: Optional[str] = None

class GraphResponse(BaseModel):
    nodes: list[GraphNode]
    edges: list[GraphEdge]

# Conversational AI Schemas
class AssistantQueryRequest(BaseModel):
    query: str
    conversation_id: Optional[str] = None

class GroundedEvidence(BaseModel):
    type: str # event, incident, device, pattern
    id: str
    title: str
    timestamp: Optional[str] = None
    snippet: str

class AssistantQueryResponse(BaseModel):
    conversation_id: str
    response: str
    tools_executed: list[str] = Field(default_factory=list)
    grounded_evidence: list[GroundedEvidence] = Field(default_factory=list)
    observed_facts: list[str] = Field(default_factory=list)
    inferred_points: list[str] = Field(default_factory=list)
    suggested_followups: list[str] = Field(default_factory=list)
    ai_provider: str
    is_live_ai: bool

# Automations Schemas
class AutomationSchema(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    trigger_type: str
    trigger_config: dict[str, Any]
    condition_config: dict[str, Any]
    action_type: str
    action_config: dict[str, Any]
    enabled: bool
    created_at: datetime.datetime
    last_executed_at: Optional[datetime.datetime] = None

    model_config = ConfigDict(from_attributes=True)

class AutomationCreate(BaseModel):
    name: str
    description: Optional[str] = None
    trigger_type: str
    trigger_config: dict[str, Any] = Field(default_factory=dict)
    condition_config: dict[str, Any] = Field(default_factory=dict)
    action_type: str
    action_config: dict[str, Any] = Field(default_factory=dict)
    enabled: bool = True

class AutomationExecutionSchema(BaseModel):
    id: int
    automation_id: str
    status: str
    trigger_event_id: Optional[str] = None
    result_summary: str
    executed_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# Notifications
class NotificationSchema(BaseModel):
    id: str
    title: str
    message: str
    priority: str
    read: bool
    related_incident_id: Optional[str] = None
    related_event_id: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# Simulator Schemas
class ScenarioInfo(BaseModel):
    id: str
    name: str
    description: str
    total_steps: int
    expected_outcome: str

class SimulatorStateResponse(BaseModel):
    is_running: bool
    is_paused: bool
    current_scenario_id: Optional[str] = None
    current_step: int
    total_steps: int
    playback_speed: float
    events_generated: int
    last_event_summary: Optional[str] = None
    available_scenarios: list[ScenarioInfo]

class SimulatorControlRequest(BaseModel):
    action: str # "start", "pause", "resume", "reset", "set_speed", "seed"
    scenario_id: Optional[str] = None
    speed: Optional[float] = 1.0

# Daily Summary Schema
class DailySummaryResponse(BaseModel):
    date: str
    total_events: int
    incidents_count: int
    activity_by_hour: list[dict[str, Any]]
    key_events: list[EventSchema]
    sequences: list[EventSequenceSchema]
    briefing: str
