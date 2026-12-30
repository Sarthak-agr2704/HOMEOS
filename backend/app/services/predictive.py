import datetime
import math
import uuid
from sqlalchemy.orm import Session
from app.models import Event, Prediction


def _circular_time_stats(events: list[Event]) -> tuple[float, float]:
    """
    Computes recency-weighted circular mean hour [0, 24) and resultant length R [0, 1].
    Handles midnight wrap-around cleanly (e.g., 23:30 and 00:30 average to 00:00).
    R close to 1.0 indicates tightly clustered timing; R close to 0 indicates dispersed timing.
    """
    if not events:
        return 12.0, 0.0

    now = datetime.datetime.now(datetime.timezone.utc)
    sin_sum = 0.0
    cos_sum = 0.0
    w_sum = 0.0

    for evt in events:
        ts = evt.occurred_at
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=datetime.timezone.utc)
        age_days = max(0.0, (now - ts).total_seconds() / 86400.0)
        # Exponential recency decay (half-life ~14 days)
        weight = math.exp(-age_days / 20.0)
        frac_hour = ts.hour + (ts.minute / 60.0)
        angle = (frac_hour / 24.0) * 2.0 * math.pi
        sin_sum += weight * math.sin(angle)
        cos_sum += weight * math.cos(angle)
        w_sum += weight

    if w_sum == 0.0:
        return 12.0, 0.0

    mean_angle = math.atan2(sin_sum, cos_sum)
    if mean_angle < 0:
        mean_angle += 2.0 * math.pi
    mean_hour = (mean_angle / (2.0 * math.pi)) * 24.0
    resultant = math.sqrt(sin_sum * sin_sum + cos_sum * cos_sum) / w_sum
    return mean_hour, max(0.0, min(1.0, resultant))


def _format_window(mean_hour: float, half_width_hours: float = 1.5) -> str:
    start_h = int((mean_hour - half_width_hours) % 24)
    end_h = int((mean_hour + half_width_hours) % 24)
    return f"{start_h:02d}:00 - {end_h:02d}:00"


def _upsert_prediction(
    db: Session,
    household_id: str,
    prediction_type: str,
    title: str,
    description: str,
    evidence: str,
    sample_size: int,
    confidence: float,
    time_window: str,
    status: str,
    now: datetime.datetime,
) -> Prediction:
    pred = (
        db.query(Prediction)
        .filter(Prediction.household_id == household_id, Prediction.prediction_type == prediction_type)
        .first()
    )
    if not pred:
        pred = Prediction(
            id=f"pred_{uuid.uuid4().hex[:12]}",
            household_id=household_id,
            prediction_type=prediction_type,
            title=title,
            description=description,
            evidence=evidence,
            sample_size=sample_size,
            confidence=confidence,
            time_window=time_window,
            status=status,
            generated_at=now,
        )
        db.add(pred)
    else:
        pred.title = title
        pred.description = description
        pred.evidence = evidence
        pred.sample_size = sample_size
        pred.confidence = confidence
        pred.time_window = time_window
        pred.status = status
        pred.generated_at = now
    return pred


def evaluate_predictions(db: Session, household_id: str) -> list[Prediction]:
    """
    Adaptive statistical routine learning using:
    - Recency-weighted circular time-of-day distributions
    - Distinct observation-day counting
    - Strict cold-start threshold (minimum 5 observations)
    - Honest consistency/dispersion scores (never arbitrary fixed confidence)
    """
    now = datetime.datetime.now(datetime.timezone.utc)
    lookback = now - datetime.timedelta(days=30)

    # 1. Delivery window learning
    delivery_events = (
        db.query(Event)
        .filter(
            Event.household_id == household_id,
            Event.event_type.in_(["package_delivered", "delivery_arrived"]),
            Event.occurred_at >= lookback,
        )
        .all()
    )
    d_count = len(delivery_events)
    d_days = len({e.occurred_at.date() for e in delivery_events})

    if d_count >= 5:
        mean_hr, consistency = _circular_time_stats(delivery_events)
        window = _format_window(mean_hr, half_width_hours=1.5 if consistency >= 0.6 else 2.5)
        score = round(min(0.95, 0.35 + (consistency * 0.45) + min(0.15, d_days * 0.02)), 2)
        status = "active" if d_days >= 2 else "emerging_pattern"
        _upsert_prediction(
            db,
            household_id,
            "delivery_expectation",
            "Calculated Delivery Window",
            f"Deliveries tend to cluster around {window} (circular consistency: {int(consistency * 100)}%).",
            f"Derived from {d_count} delivery event(s) across {d_days} distinct day(s) in the past 30 days. Not a guaranteed arrival time.",
            d_count,
            score,
            window,
            status,
            now,
        )
    else:
        _upsert_prediction(
            db,
            household_id,
            "delivery_expectation",
            "Delivery Window Learning",
            f"Collecting delivery history. Needs at least 5 observations before activating (current: {d_count}/5).",
            f"{d_count} observation(s) across {d_days} distinct day(s) recorded so far.",
            d_count,
            round(d_count / 5.0 * 0.35, 2),
            "TBD (awaiting observations)",
            "insufficient_data",
            now,
        )

    # 2. Evening ingress / household return routine (calculated, never hardcoded)
    ingress_events = (
        db.query(Event)
        .filter(
            Event.household_id == household_id,
            Event.event_type.in_(["door_opened", "motion_detected"]),
            Event.occurred_at >= lookback,
        )
        .all()
    )
    evening_events = [e for e in ingress_events if 16 <= e.occurred_at.hour <= 22]
    e_count = len(evening_events)
    e_days = len({e.occurred_at.date() for e in evening_events})

    if e_count >= 5:
        mean_hr, consistency = _circular_time_stats(evening_events)
        window = _format_window(mean_hr, half_width_hours=1.0 if consistency >= 0.7 else 2.0)
        score = round(min(0.95, 0.30 + (consistency * 0.45) + min(0.20, e_days * 0.03)), 2)
        status = "active" if e_days >= 2 else "emerging_pattern"
        _upsert_prediction(
            db,
            household_id,
            "routine_window",
            "Calculated Evening Activity Window",
            f"Evening door and motion activity clusters around {window} (consistency: {int(consistency * 100)}%).",
            f"Calculated from {e_count} event(s) across {e_days} distinct day(s) in the past 30 days.",
            e_count,
            score,
            window,
            status,
            now,
        )
    else:
        _upsert_prediction(
            db,
            household_id,
            "routine_window",
            "Evening Pattern Calibration",
            f"Accumulating evening activity observations. Requires at least 5 (current: {e_count}/5).",
            f"{e_count} evening event(s) across {e_days} distinct day(s) recorded.",
            e_count,
            round(e_count / 5.0 * 0.30, 2),
            "Under observation",
            "insufficient_data",
            now,
        )

    db.commit()
    return db.query(Prediction).filter(Prediction.household_id == household_id).all()
