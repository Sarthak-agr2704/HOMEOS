import json
import uuid
import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Automation, AutomationExecution, AuditLog
from app.schemas import AutomationSchema, AutomationCreate, AutomationExecutionSchema

router = APIRouter(prefix="/api/automations", tags=["automations"])

def serialize_automation(a: Automation) -> AutomationSchema:
    return AutomationSchema(
        id=a.id,
        name=a.name,
        description=a.description,
        trigger_type=a.trigger_type,
        trigger_config=json.loads(a.trigger_config_json or "{}"),
        condition_config=json.loads(a.condition_config_json or "{}"),
        action_type=a.action_type,
        action_config=json.loads(a.action_config_json or "{}"),
        enabled=a.enabled,
        created_at=a.created_at,
        last_executed_at=a.last_executed_at
    )

@router.get("", response_model=list[AutomationSchema])
def list_automations(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    autos = db.query(Automation).filter(Automation.household_id == hh_id).all()
    return [serialize_automation(a) for a in autos]

@router.post("", response_model=AutomationSchema)
def create_automation(data: AutomationCreate, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    new_id = f"auto_{uuid.uuid4().hex[:12]}"
    now = datetime.datetime.now(datetime.timezone.utc)

    auto = Automation(
        id=new_id,
        household_id=hh_id,
        name=data.name,
        description=data.description,
        trigger_type=data.trigger_type,
        trigger_config_json=json.dumps(data.trigger_config),
        condition_config_json=json.dumps(data.condition_config),
        action_type=data.action_type,
        action_config_json=json.dumps(data.action_config),
        enabled=data.enabled,
        created_at=now
    )
    db.add(auto)
    db.add(
        AuditLog(
            household_id=hh_id,
            actor="homeowner",
            action="CREATE_AUTOMATION",
            target_type="automation",
            target_id=new_id,
            details_json=json.dumps({"name": data.name, "action_type": data.action_type}),
            created_at=now
        )
    )
    db.commit()
    db.refresh(auto)
    return serialize_automation(auto)

@router.patch("/{automation_id}", response_model=AutomationSchema)
def toggle_or_update_automation(automation_id: str, updates: dict, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    auto = db.query(Automation).filter(Automation.id == automation_id, Automation.household_id == hh_id).first()
    if not auto:
        raise HTTPException(status_code=404, detail="Automation not found")

    if "enabled" in updates:
        auto.enabled = bool(updates["enabled"])
    if "name" in updates:
        auto.name = updates["name"]
    if "action_config" in updates:
        auto.action_config_json = json.dumps(updates["action_config"])

    db.commit()
    db.refresh(auto)
    return serialize_automation(auto)

@router.delete("/{automation_id}")
def delete_automation(automation_id: str, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    auto = db.query(Automation).filter(Automation.id == automation_id, Automation.household_id == hh_id).first()
    if not auto:
        raise HTTPException(status_code=404, detail="Automation not found")

    db.delete(auto)
    db.commit()
    return {"status": "deleted", "id": automation_id}

@router.get("/{automation_id}/executions", response_model=list[AutomationExecutionSchema])
def list_automation_executions(automation_id: str, db: Session = Depends(get_db)):
    execs = (
        db.query(AutomationExecution)
        .filter(AutomationExecution.automation_id == automation_id)
        .order_by(AutomationExecution.executed_at.desc())
        .limit(20)
        .all()
    )
    return [
        AutomationExecutionSchema(
            id=e.id,
            automation_id=e.automation_id,
            status=e.status,
            trigger_event_id=e.trigger_event_id,
            result_summary=e.result_summary,
            executed_at=e.executed_at
        )
        for e in execs
    ]
