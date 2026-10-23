from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Notification
from app.schemas import NotificationSchema

router = APIRouter(prefix="/api/notifications", tags=["notifications"])

def serialize_notification(n: Notification) -> NotificationSchema:
    return NotificationSchema(
        id=n.id,
        title=n.title,
        message=n.message,
        priority=n.priority,
        read=n.read,
        related_incident_id=n.related_incident_id,
        related_event_id=n.related_event_id,
        created_at=n.created_at
    )

@router.get("", response_model=list[NotificationSchema])
def list_notifications(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    notifs = db.query(Notification).filter(Notification.household_id == hh_id).order_by(Notification.created_at.desc()).limit(30).all()
    return [serialize_notification(n) for n in notifs]

@router.post("/{notification_id}/read")
def mark_read(notification_id: str, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    n = db.query(Notification).filter(Notification.id == notification_id, Notification.household_id == hh_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.read = True
    db.commit()
    return {"status": "success", "id": notification_id}

@router.post("/read-all")
def mark_all_read(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    db.query(Notification).filter(Notification.household_id == hh_id, Notification.read == False).update({"read": True})
    db.commit()
    return {"status": "success"}
