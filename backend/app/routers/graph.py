from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.schemas import GraphResponse
from app.services.graph import get_home_intelligence_graph

router = APIRouter(prefix="/api/graph", tags=["graph"])

@router.get("", response_model=GraphResponse)
def get_graph(
    types: Optional[list[str]] = Query(None),
    limit_events: int = 25,
    db: Session = Depends(get_db)
):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    return get_home_intelligence_graph(
        db=db,
        household_id=hh_id,
        entity_types=types,
        limit_events=limit_events
    )
