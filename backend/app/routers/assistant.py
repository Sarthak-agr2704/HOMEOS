from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Conversation, ConversationMessage
from app.schemas import AssistantQueryRequest, AssistantQueryResponse
from app.services.ai_assistant import process_assistant_query

router = APIRouter(prefix="/api/assistant", tags=["assistant"])

@router.post("/query", response_model=AssistantQueryResponse)
def query_assistant(req: AssistantQueryRequest, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    return process_assistant_query(
        db=db,
        household_id=hh_id,
        query=req.query,
        conversation_id=req.conversation_id
    )

@router.get("/conversations")
def list_conversations(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    convs = db.query(Conversation).filter(Conversation.household_id == hh_id).order_by(Conversation.created_at.desc()).limit(10).all()
    return [
        {
            "id": c.id,
            "title": c.title,
            "created_at": c.created_at.isoformat(),
            "message_count": len(c.messages)
        }
        for c in convs
    ]
