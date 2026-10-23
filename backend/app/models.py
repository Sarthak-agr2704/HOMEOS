import datetime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text, Index
from sqlalchemy.orm import relationship
from app.database import Base

def utcnow():
    return datetime.datetime.now(datetime.timezone.utc)

class Household(Base):
    __tablename__ = "households"

    id = Column(String(64), primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    timezone = Column(String(64), default="America/Los_Angeles")
    configuration = Column(Text, default="{}") # JSON
    created_at = Column(DateTime, default=utcnow)

    locations = relationship("Location", back_populates="household", cascade="all, delete-orphan")
    devices = relationship("Device", back_populates="household", cascade="all, delete-orphan")
    events = relationship("Event", back_populates="household", cascade="all, delete-orphan")
    incidents = relationship("Incident", back_populates="household", cascade="all, delete-orphan")


class Location(Base):
    __tablename__ = "locations"

    id = Column(String(64), primary_key=True, index=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String(128), nullable=False)
    type = Column(String(64), nullable=False) # entrance, living_room, perimeter, kitchen, bedroom, hallway
    floor = Column(Integer, default=1)
    coordinates_json = Column(Text, default="{}") # SVG boundaries or x/y coords

    household = relationship("Household", back_populates="locations")
    devices = relationship("Device", back_populates="location")
    events = relationship("Event", back_populates="location")
    incidents = relationship("Incident", back_populates="location")


class Device(Base):
    __tablename__ = "devices"

    id = Column(String(64), primary_key=True, index=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    location_id = Column(String(64), ForeignKey("locations.id"), nullable=True, index=True)
    name = Column(String(128), nullable=False)
    type = Column(String(64), nullable=False) # door_sensor, motion_sensor, camera, smart_lock, light, environmental
    integration_source = Column(String(64), default="simulated") # simulated, matter, alexa, homekit, zigbee
    connection_status = Column(String(32), default="online") # online, offline, degraded
    battery_level = Column(Integer, nullable=True) # 0-100%
    last_seen_at = Column(DateTime, default=utcnow)
    metadata_json = Column(Text, default="{}")

    household = relationship("Household", back_populates="devices")
    location = relationship("Location", back_populates="devices")
    events = relationship("Event", back_populates="device")


class Event(Base):
    __tablename__ = "events"

    id = Column(String(64), primary_key=True, index=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    device_id = Column(String(64), ForeignKey("devices.id"), nullable=True, index=True)
    location_id = Column(String(64), ForeignKey("locations.id"), nullable=True, index=True)
    event_type = Column(String(64), nullable=False, index=True) # motion_detected, door_opened, door_closed, package_delivered, package_moved, person_detected, sensor_fault, etc.
    occurred_at = Column(DateTime, nullable=False, default=utcnow, index=True)
    received_at = Column(DateTime, default=utcnow)
    source = Column(String(64), default="simulator")
    severity = Column(String(32), default="info") # info, low, medium, high, critical
    structured_payload_json = Column(Text, default="{}")
    is_simulated = Column(Boolean, default=True)

    household = relationship("Household", back_populates="events")
    device = relationship("Device", back_populates="events")
    location = relationship("Location", back_populates="events")
    sequence_memberships = relationship("EventSequenceMember", back_populates="event")
    incident_links = relationship("IncidentEvent", back_populates="event")

    __table_args__ = (
        Index("idx_events_household_time", "household_id", "occurred_at"),
        Index("idx_events_type_time", "event_type", "occurred_at"),
    )


class EventSequence(Base):
    __tablename__ = "event_sequences"

    id = Column(String(64), primary_key=True, index=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    title = Column(String(256), nullable=False)
    summary = Column(Text, nullable=True)
    start_time = Column(DateTime, nullable=False, index=True)
    end_time = Column(DateTime, nullable=True)
    correlation_method = Column(String(64), default="spatiotemporal") # spatiotemporal, device_chain, activity_cluster
    confidence = Column(Float, default=0.95)
    status = Column(String(32), default="active") # active, closed

    members = relationship("EventSequenceMember", back_populates="sequence", cascade="all, delete-orphan")


class EventSequenceMember(Base):
    __tablename__ = "event_sequence_members"

    id = Column(Integer, primary_key=True, autoincrement=True)
    event_sequence_id = Column(String(64), ForeignKey("event_sequences.id"), nullable=False, index=True)
    event_id = Column(String(64), ForeignKey("events.id"), nullable=False, index=True)

    sequence = relationship("EventSequence", back_populates="members")
    event = relationship("Event", back_populates="sequence_memberships")


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(String(64), primary_key=True, index=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    location_id = Column(String(64), ForeignKey("locations.id"), nullable=True, index=True)
    title = Column(String(256), nullable=False)
    severity = Column(String(32), default="medium", index=True) # low, medium, high, critical
    status = Column(String(32), default="open", index=True) # open, acknowledged, resolved
    detection_rule = Column(String(128), nullable=False)
    evidence_summary = Column(Text, nullable=False)
    
    # 4-part transparent AI Explainability
    observed_facts_json = Column(Text, default="[]") # List of factual observations
    inferred_explanations_json = Column(Text, default="[]") # Possible interpretations
    unknown_factors_json = Column(Text, default="[]") # What the system doesn't know
    recommended_action = Column(Text, nullable=False) # Suggested safe user action
    
    created_at = Column(DateTime, default=utcnow, index=True)
    acknowledged_at = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    household = relationship("Household", back_populates="incidents")
    location = relationship("Location", back_populates="incidents")
    incident_events = relationship("IncidentEvent", back_populates="incident", cascade="all, delete-orphan")


class IncidentEvent(Base):
    __tablename__ = "incident_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    incident_id = Column(String(64), ForeignKey("incidents.id"), nullable=False, index=True)
    event_id = Column(String(64), ForeignKey("events.id"), nullable=False, index=True)

    incident = relationship("Incident", back_populates="incident_events")
    event = relationship("Event", back_populates="incident_links")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(String(64), primary_key=True, index=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    prediction_type = Column(String(64), nullable=False) # routine_window, delivery_expectation, sensor_wear, unusual_deviation
    title = Column(String(256), nullable=False)
    description = Column(Text, nullable=False)
    evidence = Column(Text, nullable=False)
    sample_size = Column(Integer, default=0) # Number of historical observations
    confidence = Column(Float, default=0.0) # 0.0 to 1.0
    time_window = Column(String(128), nullable=True) # e.g. "17:00 - 19:00 weekdays"
    generated_at = Column(DateTime, default=utcnow)
    valid_until = Column(DateTime, nullable=True)
    status = Column(String(32), default="active") # active, insufficient_data, dismissed
    feedback = Column(String(32), nullable=True) # useful, incorrect, dismissed


class Automation(Base):
    __tablename__ = "automations"

    id = Column(String(64), primary_key=True, index=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String(128), nullable=False)
    description = Column(Text, nullable=True)
    trigger_type = Column(String(64), nullable=False) # event_pattern, schedule, incident_created
    trigger_config_json = Column(Text, default="{}")
    condition_config_json = Column(Text, default="{}")
    action_type = Column(String(64), nullable=False) # create_incident, notify_user, toggle_light, set_mode
    action_config_json = Column(Text, default="{}")
    enabled = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)
    last_executed_at = Column(DateTime, nullable=True)

    executions = relationship("AutomationExecution", back_populates="automation", cascade="all, delete-orphan")


class AutomationExecution(Base):
    __tablename__ = "automation_executions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    automation_id = Column(String(64), ForeignKey("automations.id"), nullable=False, index=True)
    status = Column(String(32), default="success") # success, failed, skipped
    trigger_event_id = Column(String(64), nullable=True)
    result_summary = Column(Text, nullable=False)
    executed_at = Column(DateTime, default=utcnow)

    automation = relationship("Automation", back_populates="executions")


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(String(64), primary_key=True, index=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    title = Column(String(256), default="Home Inquiry")
    created_at = Column(DateTime, default=utcnow)

    messages = relationship("ConversationMessage", back_populates="conversation", cascade="all, delete-orphan")


class ConversationMessage(Base):
    __tablename__ = "conversation_messages"

    id = Column(String(64), primary_key=True, index=True)
    conversation_id = Column(String(64), ForeignKey("conversations.id"), nullable=False, index=True)
    role = Column(String(32), nullable=False) # user, assistant, system
    content = Column(Text, nullable=False)
    evidence_references_json = Column(Text, default="[]") # Event IDs, incident IDs, facts referenced
    tool_calls_json = Column(Text, default="[]") # Tools executed during generation
    created_at = Column(DateTime, default=utcnow)

    conversation = relationship("Conversation", back_populates="messages")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(64), primary_key=True, index=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    title = Column(String(128), nullable=False)
    message = Column(Text, nullable=False)
    priority = Column(String(32), default="medium") # low, medium, high, urgent
    read = Column(Boolean, default=False)
    related_incident_id = Column(String(64), nullable=True)
    related_event_id = Column(String(64), nullable=True)
    created_at = Column(DateTime, default=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    household_id = Column(String(64), ForeignKey("households.id"), nullable=False, index=True)
    actor = Column(String(64), default="system") # system, homeowner, simulator, automation, assistant
    action = Column(String(128), nullable=False)
    target_type = Column(String(64), nullable=True)
    target_id = Column(String(64), nullable=True)
    details_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=utcnow, index=True)
