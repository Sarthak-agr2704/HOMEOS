"""
Extensible IoT Integration Architecture for HOME//OS 2.0.
- Home Assistant REST adapter (SSRF-protected)
- MQTT normalized payload validator (no arbitrary command execution)
- Ring integration status (requires official authorized developer access)
"""

from abc import ABC, abstractmethod
from typing import Any, Optional
import httpx
from app.config import settings
from app.security import validate_safe_external_url
from app.schemas import EventCreate


ALLOWED_EVENT_TYPES = {
    "motion_detected",
    "door_opened",
    "door_closed",
    "package_delivered",
    "package_moved",
    "delivery_arrived",
    "person_detected",
    "sensor_fault",
    "hardware_offline",
    "battery_critical",
    "environment_reading",
}


class IntegrationAdapter(ABC):
    name: str

    @abstractmethod
    def get_status(self) -> dict[str, Any]:
        raise NotImplementedError


class HomeAssistantAdapter(IntegrationAdapter):
    name = "home_assistant"

    def get_status(self) -> dict[str, Any]:
        configured = bool(settings.HA_BASE_URL and settings.HA_ACCESS_TOKEN)
        return {
            "id": self.name,
            "label": "Home Assistant",
            "status": "configured" if configured else "not_configured",
            "live_connected": False,
            "details": (
                "Credentials present; call /api/integrations/status?probe=true to verify reachability."
                if configured
                else "Set HA_BASE_URL and HA_ACCESS_TOKEN on the backend to connect your instance."
            ),
        }

    def fetch_states(self, allow_private: bool = False) -> list[dict[str, Any]]:
        if not settings.HA_BASE_URL or not settings.HA_ACCESS_TOKEN:
            return []
        safe_url = validate_safe_external_url(settings.HA_BASE_URL, allow_private=allow_private)
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(
                f"{safe_url}/api/states",
                headers={"Authorization": f"Bearer {settings.HA_ACCESS_TOKEN}"},
            )
            resp.raise_for_status()
            data = resp.json()
            return data if isinstance(data, list) else []


class MQTTAdapter(IntegrationAdapter):
    name = "mqtt"

    def get_status(self) -> dict[str, Any]:
        configured = bool(settings.MQTT_BROKER_HOST)
        return {
            "id": self.name,
            "label": "MQTT Broker",
            "status": "configured" if configured else "not_configured",
            "live_connected": False,
            "details": (
                f"Configured for {settings.MQTT_BROKER_HOST}:{settings.MQTT_BROKER_PORT} (TLS: {settings.MQTT_USE_TLS})."
                if configured
                else "Set MQTT_BROKER_HOST (and optional credentials/TLS) to ingest ESP32 and local IoT events."
            ),
        }


class RingAdapter(IntegrationAdapter):
    name = "ring"

    def get_status(self) -> dict[str, Any]:
        return {
            "id": self.name,
            "label": "Ring",
            "status": "blocked_platform_access",
            "live_connected": False,
            "details": (
                "Official Ring developer API access is required. Private API reverse-engineering is intentionally disabled; "
                "use the Demo Studio simulator for doorbell/motion walkthroughs."
            ),
        }


def normalize_iot_payload(
    source: str,
    event_type: str,
    device_id: Optional[str] = None,
    location_id: Optional[str] = None,
    severity: str = "info",
    payload: Optional[dict[str, Any]] = None,
) -> EventCreate:
    """
    Validates and normalizes external IoT/MQTT/Home Assistant events into HOME//OS EventCreate.
    Strictly allowlists event types and never executes commands from payload content.
    """
    normalized_type = event_type.strip().lower()
    if normalized_type not in ALLOWED_EVENT_TYPES:
        raise ValueError(f"Unsupported event_type '{normalized_type}'.")

    allowed_severities = {"info", "low", "medium", "high", "critical"}
    safe_severity = severity.lower() if severity.lower() in allowed_severities else "info"

    return EventCreate(
        event_type=normalized_type,
        device_id=device_id,
        location_id=location_id,
        severity=safe_severity,
        source=f"iot:{source.strip().lower()[:32]}",
        structured_payload=payload or {},
        is_simulated=False,
    )


def get_all_integration_statuses() -> list[dict[str, Any]]:
    return [
        HomeAssistantAdapter().get_status(),
        MQTTAdapter().get_status(),
        RingAdapter().get_status(),
    ]
