from app.models.enums import UserRole
from tests.conftest import auth_headers, make_user


def setup_ticket(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="mc@test.com")
    make_user(db_session, role=UserRole.AGENT, email="ma@test.com")
    h_cust = auth_headers(client, "mc@test.com")
    h_agent = auth_headers(client, "ma@test.com")
    ticket_id = client.post(
        "/api/v1/tickets",
        json={"subject": "Billing question", "description": "Why was I charged twice?", "priority": "MEDIUM", "category": "BILLING"},
        headers=h_cust,
    ).json()["id"]
    return ticket_id, h_cust, h_agent


def test_internal_note_hidden_from_customer(client, db_session):
    ticket_id, h_cust, h_agent = setup_ticket(client, db_session)

    client.post(f"/api/v1/tickets/{ticket_id}/messages", json={"body": "Internal note for the team", "is_internal": True}, headers=h_agent)
    client.post(f"/api/v1/tickets/{ticket_id}/messages", json={"body": "Public reply to customer", "is_internal": False}, headers=h_agent)

    customer_view = client.get(f"/api/v1/tickets/{ticket_id}/messages", headers=h_cust).json()
    bodies = [m["body"] for m in customer_view]
    assert "Internal note for the team" not in bodies
    assert "Public reply to customer" in bodies

    agent_view = client.get(f"/api/v1/tickets/{ticket_id}/messages", headers=h_agent).json()
    agent_bodies = [m["body"] for m in agent_view]
    assert "Internal note for the team" in agent_bodies


def test_customer_cannot_create_internal_note(client, db_session):
    ticket_id, h_cust, _ = setup_ticket(client, db_session)
    resp = client.post(f"/api/v1/tickets/{ticket_id}/messages", json={"body": "trying to sneak a note", "is_internal": True}, headers=h_cust)
    assert resp.status_code == 403


def test_reply_updates_waiting_customer_status(client, db_session):
    ticket_id, h_cust, h_agent = setup_ticket(client, db_session)
    client.patch(f"/api/v1/tickets/{ticket_id}", json={"status": "WAITING_CUSTOMER"}, headers=h_agent)
    client.post(f"/api/v1/tickets/{ticket_id}/messages", json={"body": "Here is more info", "is_internal": False}, headers=h_cust)

    ticket = client.get(f"/api/v1/tickets/{ticket_id}", headers=h_agent).json()
    assert ticket["status"] == "IN_PROGRESS"


def test_customer_cannot_access_other_customer_ticket(client, db_session):
    ticket_id, h_cust, _ = setup_ticket(client, db_session)
    make_user(db_session, role=UserRole.CUSTOMER, email="other@test.com")
    h_other = auth_headers(client, "other@test.com")

    resp = client.get(f"/api/v1/tickets/{ticket_id}", headers=h_other)
    assert resp.status_code == 403
