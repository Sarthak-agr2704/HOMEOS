from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Prediction
from app.schemas import PredictionSchema, PredictionFeedbackRequest
from app.services.predictive import evaluate_predictions

router = APIRouter(prefix="/api/predictions", tags=["predictions"])

def serialize_prediction(p: Prediction) -> PredictionSchema:
    return PredictionSchema(
        id=p.id,
        prediction_type=p.prediction_type,
        title=p.title,
        description=p.description,
        evidence=p.evidence,
        sample_size=p.sample_size,
        confidence=p.confidence,
        time_window=p.time_window,
        generated_at=p.generated_at,
        valid_until=p.valid_until,
        status=p.status,
        feedback=p.feedback
    )

@router.get("", response_model=list[PredictionSchema])
def list_predictions(db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    preds = evaluate_predictions(db, hh_id)
    return [serialize_prediction(p) for p in preds]

@router.post("/{prediction_id}/feedback", response_model=PredictionSchema)
def submit_prediction_feedback(
    prediction_id: str,
    req: PredictionFeedbackRequest,
    db: Session = Depends(get_db)
):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    pred = db.query(Prediction).filter(Prediction.id == prediction_id, Prediction.household_id == hh_id).first()
    if not pred:
        raise HTTPException(status_code=404, detail="Prediction not found")

    pred.feedback = req.feedback
    if req.feedback == "dismissed":
        pred.status = "dismissed"
    db.commit()
    db.refresh(pred)
    return serialize_prediction(pred)
