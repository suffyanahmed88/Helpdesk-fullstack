from datetime import datetime, timezone

from app.models.enums import TicketPriority
from app.services.ticket_service import compute_sla_deadline


def test_sla_hours_by_priority():
    base = datetime(2026, 1, 1, tzinfo=timezone.utc)
    assert compute_sla_deadline(TicketPriority.LOW, base).hour == (base.hour + 48) % 24
    assert (compute_sla_deadline(TicketPriority.LOW, base) - base).total_seconds() / 3600 == 48
    assert (compute_sla_deadline(TicketPriority.MEDIUM, base) - base).total_seconds() / 3600 == 24
    assert (compute_sla_deadline(TicketPriority.HIGH, base) - base).total_seconds() / 3600 == 8
    assert (compute_sla_deadline(TicketPriority.URGENT, base) - base).total_seconds() / 3600 == 2


def test_sla_deadline_defaults_to_now():
    before = datetime.now(timezone.utc)
    deadline = compute_sla_deadline(TicketPriority.URGENT)
    after = datetime.now(timezone.utc)
    assert before < deadline
    assert (deadline - before).total_seconds() <= 2 * 3600 + 5
    assert (deadline - after).total_seconds() >= 2 * 3600 - 5
