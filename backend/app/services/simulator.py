import datetime
import asyncio
import json
from typing import Optional
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.schemas import EventCreate, ScenarioInfo, SimulatorStateResponse
from app.services.pipeline import process_event
from app.models import Event, Incident, Device, Location, EventSequence

# Definition of Hackathon Scenarios
SCENARIOS: dict[str, dict] = {
    "scenario_a": {
        "id": "scenario_a",
        "name": "Scenario A: Normal Delivery Flow",
        "description": "Person approaches entrance, package is delivered and left securely, person departs, and homeowner retrieves package.",
        "expected_outcome": "Correlated sequence created, timeline updated, and assistant can explain the delivery.",
        "steps": [
            {
                "event_type": "motion_detected",
                "location_id": "loc_entrance",
                "device_id": "dev_entrance_motion",
                "severity": "info",
                "payload": {"confidence": 0.94, "zone": "walkway"},
                "delay": 2.0
            },
            {
                "event_type": "person_detected",
                "location_id": "loc_entrance",
                "device_id": "dev_entrance_cam",
                "severity": "info",
                "payload": {"visitor_type": "courier", "uniform_detected": "carrier_service"},
                "delay": 2.0
            },
            {
                "event_type": "package_delivered",
                "location_id": "loc_entrance",
                "device_id": "dev_entrance_cam",
                "severity": "info",
                "payload": {"carrier": "FedEx", "parcel_count": 1, "status": "front_doorstep"},
                "delay": 2.5
            },
            {
                "event_type": "person_departed",
                "location_id": "loc_entrance",
                "device_id": "dev_entrance_motion",
                "severity": "info",
                "payload": {"departure_vector": "driveway"},
                "delay": 3.0
            },
            {
                "event_type": "package_moved",
                "location_id": "loc_entrance",
                "device_id": "dev_front_door_lock",
                "severity": "info",
                "payload": {"action": "retrieved_by_resident", "package_status": "collected"},
                "delay": 2.0
            }
        ]
    },
    "scenario_b": {
        "id": "scenario_b",
        "name": "Scenario B: Unusual Entrance Activity",
        "description": "Repeated unscheduled arrivals at front entrance within 10 minutes without keycode entry.",
        "expected_outcome": "Guardian flags a reviewable high-severity incident with 4-part evidence (Observed/Inferred/Unknown/Recommended).",
        "steps": [
            {
                "event_type": "motion_detected",
                "location_id": "loc_entrance",
                "device_id": "dev_entrance_motion",
                "severity": "info",
                "payload": {"zone": "porch"},
                "delay": 1.5
            },
            {
                "event_type": "person_detected",
                "location_id": "loc_entrance",
                "device_id": "dev_entrance_cam",
                "severity": "low",
                "payload": {"visitor_type": "unrecognized", "loitering_seconds": 35},
                "delay": 2.0
            },
            {
                "event_type": "person_departed",
                "location_id": "loc_entrance",
                "device_id": "dev_entrance_motion",
                "severity": "info",
                "payload": {"dwell_time_seconds": 45},
                "delay": 2.0
            },
            {
                "event_type": "person_detected",
                "location_id": "loc_entrance",
                "device_id": "dev_entrance_cam",
                "severity": "medium",
                "payload": {"recurrence": "second_arrival_within_3min", "visitor_type": "unrecognized"},
                "delay": 2.0
            },
            {
                "event_type": "door_opened",
                "location_id": "loc_entrance",
                "device_id": "dev_front_door_lock",
                "severity": "high",
                "payload": {"entry_method": "handle_turn_attempt", "authenticated": False},
                "delay": 1.5
            }
        ]
    },
    "scenario_c": {
        "id": "scenario_c",
        "name": "Scenario C: Daily Replay Synthesis",
        "description": "Generates a full day's worth of interconnected household movements, deliveries, and evening returns.",
        "expected_outcome": "Timeline populated, 24-hour activity distribution chart active, daily summary available.",
        "steps": [
            {"event_type": "motion_detected", "location_id": "loc_kitchen", "device_id": "dev_kitchen_motion", "severity": "info", "payload": {"time": "07:15 AM"}, "delay": 0.5},
            {"event_type": "door_opened", "location_id": "loc_kitchen", "device_id": "dev_kitchen_pantry_sensor", "severity": "info", "payload": {"pantry": "opened"}, "delay": 0.5},
            {"event_type": "door_opened", "location_id": "loc_entrance", "device_id": "dev_front_door_lock", "severity": "info", "payload": {"departure": "work_commute"}, "delay": 0.5},
            {"event_type": "door_closed", "location_id": "loc_entrance", "device_id": "dev_front_door_lock", "severity": "info", "payload": {"status": "locked"}, "delay": 0.5},
            {"event_type": "package_delivered", "location_id": "loc_entrance", "device_id": "dev_entrance_cam", "severity": "info", "payload": {"carrier": "UPS"}, "delay": 0.5},
            {"event_type": "door_opened", "location_id": "loc_entrance", "device_id": "dev_front_door_lock", "severity": "info", "payload": {"arrival": "evening_return"}, "delay": 0.5},
            {"event_type": "motion_detected", "location_id": "loc_living_room", "device_id": "dev_living_motion", "severity": "info", "payload": {"zone": "sofa_area"}, "delay": 0.5}
        ]
    },
    "scenario_d": {
        "id": "scenario_d",
        "name": "Scenario D: Recurring Pattern Qualification",
        "description": "Simulates 6 verified instances of evening return to transition predictive intelligence from cold-start to active.",
        "expected_outcome": "Predictive Intelligence unlocks with qualified sample size (N=6) and 88% confidence.",
        "steps": [
            {"event_type": "door_opened", "location_id": "loc_entrance", "device_id": "dev_front_door_lock", "severity": "info", "payload": {"cycle": 1, "day": "Monday"}, "delay": 0.4},
            {"event_type": "door_opened", "location_id": "loc_entrance", "device_id": "dev_front_door_lock", "severity": "info", "payload": {"cycle": 2, "day": "Tuesday"}, "delay": 0.4},
            {"event_type": "door_opened", "location_id": "loc_entrance", "device_id": "dev_front_door_lock", "severity": "info", "payload": {"cycle": 3, "day": "Wednesday"}, "delay": 0.4},
            {"event_type": "door_opened", "location_id": "loc_entrance", "device_id": "dev_front_door_lock", "severity": "info", "payload": {"cycle": 4, "day": "Thursday"}, "delay": 0.4},
            {"event_type": "door_opened", "location_id": "loc_entrance", "device_id": "dev_front_door_lock", "severity": "info", "payload": {"cycle": 5, "day": "Friday"}, "delay": 0.4},
            {"event_type": "door_opened", "location_id": "loc_entrance", "device_id": "dev_front_door_lock", "severity": "info", "payload": {"cycle": 6, "day": "Monday"}, "delay": 0.4}
        ]
    },
    "scenario_e": {
        "id": "scenario_e",
        "name": "Scenario E: Device Sensor Telemetry Failure",
        "description": "Sensor repeatedly emits battery and link faults, leading to a degraded device status.",
        "expected_outcome": "Device connection marked degraded; Guardian creates hardware warning incident.",
        "steps": [
            {"event_type": "sensor_fault", "location_id": "loc_garage", "device_id": "dev_garage_sensor", "severity": "low", "payload": {"error": "rf_packet_loss_15pct"}, "delay": 1.0},
            {"event_type": "sensor_fault", "location_id": "loc_garage", "device_id": "dev_garage_sensor", "severity": "medium", "payload": {"error": "low_voltage_2.1v"}, "delay": 1.0},
            {"event_type": "hardware_offline", "location_id": "loc_garage", "device_id": "dev_garage_sensor", "severity": "high", "payload": {"error": "keepalive_timeout"}, "delay": 1.0}
        ]
    },
    "scenario_f": {
        "id": "scenario_f",
        "name": "Scenario F: Care & Wellbeing Routine Awareness",
        "description": "Routine morning movement in kitchen is delayed during an active monitoring window.",
        "expected_outcome": "Gentle suggestion to check in on household member rather than an alarmist medical claim.",
        "steps": [
            {"event_type": "motion_detected", "location_id": "loc_bedroom", "device_id": "dev_bedroom_sensor", "severity": "info", "payload": {"wakeup_shift": True}, "delay": 1.5},
            {"event_type": "routine_deviation", "location_id": "loc_kitchen", "device_id": "dev_kitchen_motion", "severity": "low", "payload": {"expected_time": "08:00 AM", "actual": "no_motion_by_09:30"}, "delay": 1.5}
        ]
    }
}

class EventSimulator:
    def __init__(self):
        self.is_running = False
        self.is_paused = False
        self.current_scenario_id: Optional[str] = None
        self.current_step = 0
        self.total_steps = 0
        self.playback_speed = 1.0
        self.events_generated = 0
        self.last_event_summary: Optional[str] = None
        self._task: Optional[asyncio.Task] = None

    def get_state(self) -> SimulatorStateResponse:
        available = [
            ScenarioInfo(
                id=s["id"],
                name=s["name"],
                description=s["description"],
                total_steps=len(s["steps"]),
                expected_outcome=s["expected_outcome"]
            )
            for s in SCENARIOS.values()
        ]
        return SimulatorStateResponse(
            is_running=self.is_running,
            is_paused=self.is_paused,
            current_scenario_id=self.current_scenario_id,
            current_step=self.current_step,
            total_steps=self.total_steps,
            playback_speed=self.playback_speed,
            events_generated=self.events_generated,
            last_event_summary=self.last_event_summary,
            available_scenarios=available
        )

    def start_scenario(self, scenario_id: str, speed: float = 1.0, household_id: str = "hh_haven_01"):
        if scenario_id not in SCENARIOS:
            raise ValueError(f"Unknown scenario: {scenario_id}")

        self.reset()
        self.current_scenario_id = scenario_id
        self.total_steps = len(SCENARIOS[scenario_id]["steps"])
        self.playback_speed = max(0.2, min(speed, 10.0))
        self.is_running = True
        self.is_paused = False

        self._task = asyncio.create_task(self._run_loop(scenario_id, household_id))

    def pause(self):
        self.is_paused = True

    def resume(self):
        self.is_paused = False

    def reset(self):
        if self._task and not self._task.done():
            self._task.cancel()
        self.is_running = False
        self.is_paused = False
        self.current_scenario_id = None
        self.current_step = 0
        self.total_steps = 0

    def set_speed(self, speed: float):
        self.playback_speed = max(0.2, min(speed, 10.0))

    async def _run_loop(self, scenario_id: str, household_id: str):
        steps = SCENARIOS[scenario_id]["steps"]
        try:
            for idx, step_data in enumerate(steps):
                while self.is_paused:
                    await asyncio.sleep(0.3)

                # Execute step
                db = SessionLocal()
                try:
                    evt_create = EventCreate(
                        event_type=step_data["event_type"],
                        location_id=step_data.get("location_id"),
                        device_id=step_data.get("device_id"),
                        severity=step_data.get("severity", "info"),
                        structured_payload=step_data.get("payload", {}),
                        source="simulator",
                        is_simulated=True
                    )
                    ev = process_event(db, evt_create, household_id)
                    self.current_step = idx + 1
                    self.events_generated += 1
                    self.last_event_summary = f"{ev.event_type} at {ev.location.name if ev.location else 'Home'}"
                finally:
                    db.close()

                # Delay between steps modified by speed
                delay = step_data.get("delay", 2.0) / self.playback_speed
                await asyncio.sleep(delay)

            self.is_running = False
            self.last_event_summary = f"Scenario '{SCENARIOS[scenario_id]['name']}' completed successfully."
        except asyncio.CancelledError:
            self.is_running = False
        except Exception as e:
            self.is_running = False
            self.last_event_summary = f"Error during playback: {str(e)}"

simulator = EventSimulator()
