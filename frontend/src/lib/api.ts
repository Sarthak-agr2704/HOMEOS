import {
  HomeOverviewModel,
  EventModel,
  EventDetailModel,
  IncidentModel,
  PredictionModel,
  AssistantQueryResponseModel,
  AutomationModel,
  DeviceModel,
  NotificationModel,
  SimulatorStateModel,
  DailySummaryModel,
  GraphModel,
  SettingsModel,
  AuditLogModel
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {})
      },
      cache: 'no-store'
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`API Error ${res.status}: ${errText || res.statusText}`);
    }

    return await res.json();
  } catch (err: unknown) {
    console.error(`Fetch error at ${endpoint}:`, err);
    throw err;
  }
}

export const api = {
  // Health
  checkHealth: () => fetchJson<{ status: string; pipeline_state: string }>('/api/health'),

  // Home Overview
  getHomeOverview: () => fetchJson<HomeOverviewModel>('/api/home/overview'),
  getHomeState: () => fetchJson<{ status: string; open_incidents: number }>('/api/home/state'),

  // Events & Search
  getEvents: (params?: { event_type?: string; location_id?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.event_type) query.append('event_type', params.event_type);
    if (params?.location_id) query.append('location_id', params.location_id);
    if (params?.limit) query.append('limit', params.limit.toString());
    return fetchJson<EventModel[]>(`/api/events?${query.toString()}`);
  },
  getEventDetail: (id: string) => fetchJson<EventDetailModel>(`/api/events/${id}`),
  getRelatedEvents: (id: string) => fetchJson<EventModel[]>(`/api/events/${id}/related`),
  searchEvents: (searchReq: Record<string, unknown>) =>
    fetchJson<EventModel[]>('/api/events/search', {
      method: 'POST',
      body: JSON.stringify(searchReq)
    }),

  // Incidents
  getIncidents: (params?: { status?: string; severity?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.severity) query.append('severity', params.severity);
    return fetchJson<IncidentModel[]>(`/api/incidents?${query.toString()}`);
  },
  getIncidentDetail: (id: string) => fetchJson<IncidentModel>(`/api/incidents/${id}`),
  acknowledgeIncident: (id: string, note?: string) =>
    fetchJson<IncidentModel>(`/api/incidents/${id}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ action: 'acknowledge', note })
    }),
  resolveIncident: (id: string, note?: string) =>
    fetchJson<IncidentModel>(`/api/incidents/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ action: 'resolve', note })
    }),

  // Timeline & Daily Replay
  getTimeline: (date?: string) => {
    const query = date ? `?date=${date}` : '';
    return fetchJson<EventModel[]>(`/api/timeline${query}`);
  },
  getDailySummary: (date?: string) => {
    const query = date ? `?date=${date}` : '';
    return fetchJson<DailySummaryModel>(`/api/timeline/daily-summary${query}`);
  },

  // Home Intelligence Graph
  getGraph: (types?: string[]) => {
    const query = types ? `?types=${types.join('&types=')}` : '';
    return fetchJson<GraphModel>(`/api/graph${query}`);
  },

  // Predictions
  getPredictions: () => fetchJson<PredictionModel[]>('/api/predictions'),
  submitPredictionFeedback: (id: string, feedback: string) =>
    fetchJson<PredictionModel>(`/api/predictions/${id}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ feedback })
    }),

  // Conversational AI
  queryAssistant: (query: string, conversation_id?: string) =>
    fetchJson<AssistantQueryResponseModel>('/api/assistant/query', {
      method: 'POST',
      body: JSON.stringify({ query, conversation_id })
    }),

  // Automations
  getAutomations: () => fetchJson<AutomationModel[]>('/api/automations'),
  toggleAutomation: (id: string, enabled: boolean) =>
    fetchJson<AutomationModel>(`/api/automations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled })
    }),

  // Devices
  getDevices: () => fetchJson<DeviceModel[]>('/api/devices'),
  getDeviceDetail: (id: string) => fetchJson<{ device: DeviceModel; recent_events: EventModel[] }>(`/api/devices/${id}`),

  // Simulator
  getSimulatorState: () => fetchJson<SimulatorStateModel>('/api/simulator/state'),
  controlSimulator: (action: string, scenario_id?: string, speed: number = 1.0) =>
    fetchJson<SimulatorStateModel>('/api/simulator/action', {
      method: 'POST',
      body: JSON.stringify({ action, scenario_id, speed })
    }),

  // Notifications
  getNotifications: () => fetchJson<NotificationModel[]>('/api/notifications'),
  markNotificationRead: (id: string) =>
    fetchJson<{ status: string }>(`/api/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () =>
    fetchJson<{ status: string }>('/api/notifications/read-all', { method: 'POST' }),

  // Settings
  getSettings: () => fetchJson<SettingsModel>('/api/settings'),
  getAuditLogs: () => fetchJson<AuditLogModel[]>('/api/settings/audit-logs'),

  // MCP Gateway
  getMCPTools: () => fetchJson<Record<string, unknown>>('/api/mcp/tools')
};
