from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db, Base, engine
from app.config import settings
from app.schemas import SimulatorStateResponse, SimulatorControlRequest
from app.services.simulator import simulator
from app.seed_data import seed_database

router = APIRouter(prefix="/api/simulator", tags=["simulator"])

@router.get("/state", response_model=SimulatorStateResponse)
def get_simulator_state():
    return simulator.get_state()

@router.post("/action", response_model=SimulatorStateResponse)
def handle_simulator_action(req: SimulatorControlRequest, db: Session = Depends(get_db)):
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    if req.action == "start":
        if not req.scenario_id:
            raise HTTPException(status_code=400, detail="scenario_id is required to start")
        simulator.start_scenario(req.scenario_id, speed=req.speed or 1.0, household_id=hh_id)

    elif req.action == "pause":
        simulator.pause()

    elif req.action == "resume":
        simulator.resume()

    elif req.action == "reset":
        simulator.reset()

    elif req.action == "set_speed":
        if req.speed:
            simulator.set_speed(req.speed)

    elif req.action == "seed":
        simulator.reset()
        seed_database(db)

    else:
        raise HTTPException(status_code=400, detail=f"Unsupported action: {req.action}")

    return simulator.get_state()
