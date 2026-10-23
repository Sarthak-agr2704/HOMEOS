import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app.models import Household, Location, Device, Event
from app.services.ai_assistant import process_assistant_query
from app.seed_data import seed_database

@pytest.fixture
def test_db():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()
    seed_database(db)
    yield db
    db.close()

def test_assistant_grounded_delivery_query(test_db):
    res = process_assistant_query(test_db, "hh_haven_01", "When was the last delivery?")
    assert res.response != ""
    assert len(res.tools_executed) > 0
    assert "search_events" in res.tools_executed or "get_recent_events" in res.tools_executed
    assert len(res.grounded_evidence) > 0
    assert "delivery" in res.response.lower() or "package" in res.response.lower()

def test_assistant_historical_similarity_query(test_db):
    res = process_assistant_query(test_db, "hh_haven_01", "Has anything similar happened before?")
    assert res.response != ""
    assert "get_historical_patterns" in res.tools_executed or "get_predictions" in res.tools_executed
    assert len(res.observed_facts) > 0
