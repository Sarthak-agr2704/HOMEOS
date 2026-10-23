import pytest
import datetime
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app.models import Household, Location, Device, Event
from app.schemas import EventCreate
from app.services.pipeline import process_event
from app.services.correlation import correlate_event

@pytest.fixture
def test_db():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()
    
    # Setup test household and location
    hh = Household(id="hh_test", name="Test Residence", timezone="UTC")
    loc = Location(id="loc_test", household_id="hh_test", name="Front Door", type="entrance", floor=1)
    dev = Device(id="dev_test", household_id="hh_test", location_id="loc_test", name="Door Sensor", type="door_sensor")
    db.add_all([hh, loc, dev])
    db.commit()

    yield db
    db.close()

def test_process_event_ingestion_and_correlation(test_db):
    event_in = EventCreate(
        event_type="door_opened",
        device_id="dev_test",
        location_id="loc_test",
        severity="info",
        source="test",
        structured_payload={"test_flag": True}
    )
    
    evt = process_event(test_db, event_in, "hh_test")
    assert evt.id is not None
    assert evt.event_type == "door_opened"
    assert evt.household_id == "hh_test"
    
    # Check persistence
    persisted = test_db.query(Event).filter(Event.id == evt.id).first()
    assert persisted is not None
    assert persisted.location_id == "loc_test"
    
    # Verify sequence was created
    assert len(persisted.sequence_memberships) > 0
    seq_id = persisted.sequence_memberships[0].event_sequence_id
    assert seq_id is not None
