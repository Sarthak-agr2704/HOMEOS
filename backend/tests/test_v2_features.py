import datetime
import pytest
from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token,
    validate_safe_external_url,
    authorize_action,
)
from app.services.ai_providers import get_active_ai_provider_label
from app.services.memory import _cosine_similarity, _tokenize_for_similarity
from app.services.predictive import _circular_time_stats
from app.services.integrations import normalize_iot_payload, get_all_integration_statuses


def test_password_hashing_and_verification():
    pw = "ambient-home-secret-2026"
    stored = hash_password(pw)
    assert stored.startswith("scrypt$")
    assert verify_password(pw, stored) is True
    assert verify_password("wrong-password", stored) is False


def test_access_token_roundtrip():
    token = create_access_token(user_id="usr_1", household_id="hh_alpha", role="owner", ttl_seconds=60)
    payload = verify_access_token(token)
    assert payload["sub"] == "usr_1"
    assert payload["hh"] == "hh_alpha"
    assert payload["role"] == "owner"


def test_ssrf_protection():
    assert validate_safe_external_url("https://home.example.com/") == "https://home.example.com"
    with pytest.raises(ValueError):
        validate_safe_external_url("http://169.254.169.254/latest/meta-data/")
    with pytest.raises(ValueError):
        validate_safe_external_url("ftp://example.com/file")


def test_action_authorization_policy():
    ok, _ = authorize_action("get_home_state")
    assert ok is True

    ok_toggle, _ = authorize_action("toggle_light", user_confirmed=False)
    assert ok_toggle is False

    ok_toggle_confirmed, _ = authorize_action("toggle_light", user_confirmed=True)
    assert ok_toggle_confirmed is True

    ok_unlock, _ = authorize_action("unlock_door", user_confirmed=True)
    assert ok_unlock is False

    ok_disarm, _ = authorize_action("disarm_security", user_confirmed=True)
    assert ok_disarm is False


def test_ai_provider_label_fallback():
    label, is_live = get_active_ai_provider_label()
    assert isinstance(label, str) and len(label) > 0
    assert isinstance(is_live, bool)


def test_hybrid_similarity_ranking():
    q = _tokenize_for_similarity("package arrived front entrance")
    d_match = _tokenize_for_similarity("package delivered Front Entrance Doorbell")
    d_unrelated = _tokenize_for_similarity("battery critical Bedroom Sensor")
    assert _cosine_similarity(q, d_match) > _cosine_similarity(q, d_unrelated)


def test_circular_time_midnight_wrap():
    class _Evt:
        def __init__(self, dt):
            self.occurred_at = dt

    now = datetime.datetime.now(datetime.timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    e1 = _Evt(now.replace(hour=23, minute=30) - datetime.timedelta(days=1))
    e2 = _Evt(now.replace(hour=0, minute=30))
    mean_hr, consistency = _circular_time_stats([e1, e2])
    assert mean_hr < 1.0 or mean_hr > 23.0
    assert consistency > 0.9


def test_iot_normalization_and_allowlist():
    evt = normalize_iot_payload(
        source="mqtt",
        event_type="door_opened",
        location_id="loc_entrance",
        severity="info",
        payload={"contact": "open"},
    )
    assert evt.source == "iot:mqtt"
    assert evt.is_simulated is False

    with pytest.raises(ValueError):
        normalize_iot_payload(source="mqtt", event_type="exec_shell_command")


def test_integration_statuses_honest():
    statuses = {s["id"]: s for s in get_all_integration_statuses()}
    assert "home_assistant" in statuses
    assert "mqtt" in statuses
    assert "ring" in statuses
    assert statuses["ring"]["status"] == "blocked_platform_access"
    assert statuses["ring"]["live_connected"] is False
