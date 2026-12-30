from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.security import get_active_household_id
from app.models import Conversation
from app.schemas import AssistantQueryRequest, AssistantQueryResponse
from app.services.ai_assistant import process_assistant_query, stream_assistant_query

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


@router.post("/query", response_model=AssistantQueryResponse)
def query_assistant(
    req: AssistantQueryRequest,
    db: Session = Depends(get_db),
    hh_id: str = Depends(get_active_household_id),
):
    return process_assistant_query(
        db=db,
        household_id=hh_id,
        query=req.query,
        conversation_id=req.conversation_id,
    )


@router.post("/stream")
def stream_assistant(
    req: AssistantQueryRequest,
    db: Session = Depends(get_db),
    hh_id: str = Depends(get_active_household_id),
):
    """Real SSE endpoint streaming tool activity, response chunks, and grounded evidence."""
    return StreamingResponse(
        stream_assistant_query(
            db=db,
            household_id=hh_id,
            query=req.query,
            conversation_id=req.conversation_id,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/conversations")
def list_conversations(
    db: Session = Depends(get_db),
    hh_id: str = Depends(get_active_household_id),
):
    convs = (
        db.query(Conversation)
        .filter(Conversation.household_id == hh_id)
        .order_by(Conversation.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": c.id,
            "title": c.title,
            "created_at": c.created_at.isoformat(),
            "message_count": len(c.messages),
        }
        for c in convs
    ]


@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    hh_id: str = Depends(get_active_household_id),
):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.household_id == hh_id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    db.delete(conv)
    db.commit()
    return {"status": "deleted", "conversation_id": conversation_id}
