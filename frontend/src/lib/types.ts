export interface LocationModel {
  id: string;
  name: string;
  type: string;
  floor: number;
  coordinates?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface DeviceModel {
  id: string;
  name: string;
  type: string;
  location_id?: string;
  location_name?: string;
  integration_source: string;
  connection_status: 'online' | 'offline' | 'degraded';
  battery_level?: number;
  last_seen_at: string;
  metadata?: Record<string, unknown>;
}

export interface EventModel {
  id: string;
  event_type: string;
  device_id?: string;
  device_name?: string;
  location_id?: string;
  location_name?: string;
  occurred_at: string;
  received_at: string;
  source: string;
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical';
  structured_payload: Record<string, unknown>;
  is_simulated: boolean;
  sequence_id?: string;
  incident_id?: string;
}

export interface EventDetailModel extends EventModel {
  related_events: EventModel[];
  previous_event?: EventModel;
  next_event?: EventModel;
  ai_explanation?: string;
}

export interface IncidentModel {
  id: string;
  title: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'acknowledged' | 'resolved';
  location_id?: string;
  location_name?: string;
  detection_rule: string;
  evidence_summary: string;
  observed_facts: string[];
  inferred_explanations: string[];
  unknown_factors: string[];
  recommended_action: string;
  created_at: string;
  acknowledged_at?: string;
  resolved_at?: string;
  triggering_events: EventModel[];
}

export interface EventSequenceModel {
  id: string;
  title: string;
  summary?: string;
  start_time: string;
  end_time?: string;
  correlation_method: string;
  confidence: number;
  status: string;
  event_count: number;
}

export interface PredictionModel {
  id: string;
  prediction_type: string;
  title: string;
  description: string;
  evidence: string;
  sample_size: number;
  confidence: number;
  time_window?: string;
  generated_at: string;
  valid_until?: string;
  status: 'active' | 'insufficient_data' | 'dismissed' | 'learning' | 'emerging_pattern' | 'established' | 'pattern_changed' | 'expired';
  feedback?: 'useful' | 'incorrect' | 'dismissed';
}

export interface IntelligenceBriefingModel {
  headline: string;
  summary: string;
  key_observations: string[];
  active_concerns: string[];
  confidence_level: string;
  generated_at: string;
  supporting_event_ids: string[];
  is_simulated_ai: boolean;
}

export interface HomeOverviewModel {
  household_name: string;
  household_state: string;
  monitoring_status: string;
  local_time: string;
  events_recorded_today: number;
  incidents_requiring_review: number;
  connected_devices_count: number;
  active_predictions_count: number;
  briefing: IntelligenceBriefingModel;
  latest_prediction?: PredictionModel;
  recent_events: EventModel[];
  unresolved_incidents: IncidentModel[];
  locations: LocationModel[];
}

export interface GraphNodeModel {
  id: string;
  label: string;
  type: 'household' | 'location' | 'device' | 'event' | 'sequence' | 'incident' | 'prediction';
  sub_label?: string;
  status?: string;
  metadata: Record<string, unknown>;
}

export interface GraphEdgeModel {
  id: string;
  source: string;
  target: string;
  relation: string;
  label?: string;
}

export interface GraphModel {
  nodes: GraphNodeModel[];
  edges: GraphEdgeModel[];
}

export interface GroundedEvidenceModel {
  type: string;
  id: string;
  title: string;
  timestamp?: string;
  snippet: string;
}

export interface AssistantQueryResponseModel {
  conversation_id: string;
  response: string;
  tools_executed: string[];
  grounded_evidence: GroundedEvidenceModel[];
  observed_facts: string[];
  inferred_points: string[];
  suggested_followups: string[];
  ai_provider: string;
  is_live_ai: boolean;
}

export interface AutomationModel {
  id: string;
  name: string;
  description?: string;
  trigger_type: string;
  trigger_config: Record<string, unknown>;
  condition_config: Record<string, unknown>;
  action_type: string;
  action_config: Record<string, unknown>;
  enabled: boolean;
  created_at: string;
  last_executed_at?: string;
}

export interface NotificationModel {
  id: string;
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  read: boolean;
  related_incident_id?: string;
  related_event_id?: string;
  created_at: string;
}

export interface ScenarioInfoModel {
  id: string;
  name: string;
  description: string;
  total_steps: number;
  expected_outcome: string;
}

export interface SimulatorStateModel {
  is_running: boolean;
  is_paused: boolean;
  current_scenario_id?: string;
  current_step: number;
  total_steps: number;
  playback_speed: number;
  events_generated: number;
  last_event_summary?: string;
  available_scenarios: ScenarioInfoModel[];
}

export interface DailySummaryModel {
  date: string;
  total_events: number;
  incidents_count: number;
  activity_by_hour: { hour: number; label: string; count: number }[];
  key_events: EventModel[];
  sequences: EventSequenceModel[];
  briefing: string;
}

export interface SettingsModel {
  household_name?: string;
  timezone?: string;
  ai_provider_status?: string;
  [key: string]: unknown;
}

export interface AuditLogModel {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target_type?: string;
}
