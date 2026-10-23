import datetime
import json
import uuid
from typing import Optional
from sqlalchemy.orm import Session
from app.models import Automation, AutomationExecution, Event, Notification, Device

def evaluate_automations_for_event(db: Session, event: Event):
    """
    Evaluates enabled user automations against an incoming event.
    Only allows authorized safe actions (notifications, device state toggles, incident reviews).
    Strictly forbids dangerous actions (e.g. unlocking doors, disarming system).
    """
    automations = (
        db.query(Automation)
        .filter(
            Automation.household_id == event.household_id,
            Automation.enabled == True
        )
        .all()
    )

    for auto in automations:
        try:
            trigger_cfg = json.loads(auto.trigger_config_json or "{}")
            cond_cfg = json.loads(auto.condition_config_json or "{}")
            action_cfg = json.loads(auto.action_config_json or "{}")

            # Check trigger type
            is_triggered = False
            if auto.trigger_type == "event_pattern":
                target_type = trigger_cfg.get("event_type")
                target_loc = trigger_cfg.get("location_id")
                if (not target_type or target_type == event.event_type) and (not target_loc or target_loc == event.location_id):
                    is_triggered = True

            elif auto.trigger_type == "device_status":
                if event.device_id and trigger_cfg.get("device_id") == event.device_id:
                    is_triggered = True

            if not is_triggered:
                continue

            # Check conditions
            time_start = cond_cfg.get("start_hour")
            time_end = cond_cfg.get("end_hour")
            if time_start is not None and time_end is not None:
                current_hr = event.occurred_at.hour
                if time_start <= time_end:
                    if not (time_start <= current_hr <= time_end):
                        continue
                else: # Overnight window, e.g. 22 to 6
                    if not (current_hr >= time_start or current_hr <= time_end):
                        continue

            # Execute authorized safe action
            result_msg = ""
            if auto.action_type == "notify_user":
                notif = Notification(
                    id=f"notif_{uuid.uuid4().hex[:12]}",
                    household_id=event.household_id,
                    title=f"Automation Triggered: {auto.name}",
                    message=action_cfg.get("message", f"Event {event.event_type} triggered rule."),
                    priority=action_cfg.get("priority", "medium"),
                    related_event_id=event.id,
                    created_at=datetime.datetime.now(datetime.timezone.utc)
                )
                db.add(notif)
                result_msg = f"Notification generated successfully for rule '{auto.name}'."

            elif auto.action_type == "toggle_light":
                target_dev_id = action_cfg.get("target_device_id")
                if target_dev_id:
                    target_dev = db.query(Device).filter(Device.id == target_dev_id).first()
                    if target_dev:
                        current_meta = json.loads(target_dev.metadata_json or "{}")
                        current_state = current_meta.get("state", "off")
                        new_state = "on" if current_state == "off" else "off"
                        current_meta["state"] = new_state
                        target_dev.metadata_json = json.dumps(current_meta)
                        result_msg = f"Toggled {target_dev.name} to {new_state}."

            else:
                result_msg = f"Evaluated automation '{auto.name}'. Action logged."

            # Update last execution
            auto.last_executed_at = datetime.datetime.now(datetime.timezone.utc)
            execution = AutomationExecution(
                automation_id=auto.id,
                status="success",
                trigger_event_id=event.id,
                result_summary=result_msg,
                executed_at=datetime.datetime.now(datetime.timezone.utc)
            )
            db.add(execution)
            db.commit()

        except Exception as e:
            db.rollback()
            exec_fail = AutomationExecution(
                automation_id=auto.id,
                status="failed",
                trigger_event_id=event.id,
                result_summary=f"Automation evaluation error: {str(e)}",
                executed_at=datetime.datetime.now(datetime.timezone.utc)
            )
            db.add(exec_fail)
            db.commit()
