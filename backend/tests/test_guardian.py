import pytest
import datetime
import json
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app.models import Household, Location, Device, Event, Incident
from app.schemas import EventCreate
from app.services.pipeline import process_event

@pytest.fixture
def test_db():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()
    
    hh = Household(id="hh_test", name="Test Residence", timezone="UTC")
    loc = Location(id="loc_entrance", household_id="hh_test", name="Front Entrance", type="entrance", floor=1)
    dev = Device(id="dev_entrance", household_id="hh_test", location_id="loc_entrance", name="Entrance Cam", type="camera")
    db.add_all([hh, loc, dev])
    db.commit()

    yield db
    db.close()

def test_guardian_unusual_entrance_detection(test_db):
    now = datetime.datetime.now(datetime.timezone.utc)
    
    # Ingest 3 rapid entrance events within 5 minutes
    for i in range(3):
        t = now - datetime.timedelta(minutes=3 - i)
        evt_in = EventCreate(
            event_type="person_detected",
            location_id="loc_entrance",
            device_id="dev_entrance",
            severity="info",
            occurred_at=t
        )
        process_event(test_db, evt_in, "hh_test")

    # Verify incident was created
    incidents = test_db.query(Incident).filter(Incident.household_id == "hh_test").all()
    assert len(incidents) >= 1
    inc = incidents[0]
    assert inc.detection_rule == "UNUSUAL_ENTRANCE_RECURRENCE"
    assert inc.severity == "high"
    assert inc.status == "open"
    
    # Verify 4-part transparent AI explainability
    observed = json.loads(inc.observed_facts_json)
    assert len(observed) >= 1
    assert "entrance" in observed[0].lower()
    
    inferred = json.loads(inc.inferred_explanations_json)
    assert len(inferred) >= 1
    
    unknown = json.loads(inc.unknown_factors_json)
    assert len(unknown) >= 1
    
    assert inc.recommended_action != ""
