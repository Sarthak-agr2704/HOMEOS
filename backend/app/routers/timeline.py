import datetime
from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import EventSequence, Event
from app.schemas import DailySummaryResponse, EventSchema, EventSequenceSchema
from app.services.memory import get_daily_replay_summary
from app.routers.events import serialize_event

router = APIRouter(prefix="/api/timeline", tags=["timeline"])

@router.get("", response_model=list[EventSchema])
def get_timeline(
    date: Optional[str] = None, # YYYY-MM-DD
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    q = db.query(Event).filter(Event.household_id == hh_id)

    if date:
        try:
            target_d = datetime.date.fromisoformat(date)
            start_dt = datetime.datetime.combine(target_d, datetime.time.min).replace(tzinfo=datetime.timezone.utc)
            end_dt = datetime.datetime.combine(target_d, datetime.time.max).replace(tzinfo=datetime.timezone.utc)
            q = q.filter(Event.occurred_at >= start_dt, Event.occurred_at <= end_dt)
        except Exception:
            pass

    events = q.order_by(Event.occurred_at.desc()).offset(offset).limit(limit).all()
    return [serialize_event(e) for e in events]

@router.get("/daily-summary", response_model=DailySummaryResponse)
def get_timeline_daily_summary(
    date: Optional[str] = None, # YYYY-MM-DD
    db: Session = Depends(get_db)
):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    target_d = None
    if date:
        try:
            target_d = datetime.date.fromisoformat(date)
        except Exception:
            pass

    return get_daily_replay_summary(db, hh_id, target_d)
