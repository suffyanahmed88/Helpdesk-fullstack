from app.models.enums import UserRole
from tests.conftest import auth_headers, make_user


def create_ticket(client, headers, **overrides):
    payload = {
        "subject": "Cannot log in",
        "description": "Getting an error on the login page.",
        "priority": "HIGH",
        "category": "TECHNICAL",
        **overrides,
    }
    return client.post("/api/v1/tickets", json=payload, headers=headers)


def test_customer_can_create_ticket(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="c1@test.com")
    headers = auth_headers(client, "c1@test.com")
    resp = create_ticket(client, headers)
    assert resp.status_code == 201
    body = resp.json()
    assert body["status"] == "OPEN"
    assert body["priority"] == "HIGH"
    assert body["sla_deadline"] is not None


def test_agent_cannot_create_ticket(client, db_session):
    make_user(db_session, role=UserRole.AGENT, email="agent@test.com")
    headers = auth_headers(client, "agent@test.com")
    resp = create_ticket(client, headers)
    assert resp.status_code == 403


def test_agent_can_list_all_tickets_and_customer_only_own(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="cust1@test.com")
    make_user(db_session, role=UserRole.CUSTOMER, email="cust2@test.com")
    make_user(db_session, role=UserRole.AGENT, email="ag1@test.com")

    h1 = auth_headers(client, "cust1@test.com")
    h2 = auth_headers(client, "cust2@test.com")
    create_ticket(client, h1, subject="Ticket from customer 1")
    create_ticket(client, h2, subject="Ticket from customer 2")

    resp1 = client.get("/api/v1/tickets", headers=h1)
    assert resp1.status_code == 200
    assert resp1.json()["total"] == 1
    assert resp1.json()["items"][0]["subject"] == "Ticket from customer 1"

    agent_headers = auth_headers(client, "ag1@test.com")
    resp_agent = client.get("/api/v1/tickets", headers=agent_headers)
    assert resp_agent.json()["total"] == 2


def test_status_update_and_activity_log(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="cust3@test.com")
    make_user(db_session, role=UserRole.AGENT, email="ag2@test.com")
    h_cust = auth_headers(client, "cust3@test.com")
    h_agent = auth_headers(client, "ag2@test.com")

    ticket_id = create_ticket(client, h_cust).json()["id"]

    resp = client.patch(f"/api/v1/tickets/{ticket_id}", json={"status": "IN_PROGRESS"}, headers=h_agent)
    assert resp.status_code == 200
    assert resp.json()["status"] == "IN_PROGRESS"

    activity_resp = client.get(f"/api/v1/tickets/{ticket_id}/activity", headers=h_agent)
    actions = [a["action"] for a in activity_resp.json()]
    assert "TICKET_CREATED" in actions
    assert "STATUS_CHANGED" in actions


def test_customer_cannot_change_status(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="cust4@test.com")
    h_cust = auth_headers(client, "cust4@test.com")
    ticket_id = create_ticket(client, h_cust).json()["id"]

    resp = client.patch(f"/api/v1/tickets/{ticket_id}", json={"status": "RESOLVED"}, headers=h_cust)
    assert resp.status_code == 403


def test_assignment_creates_notification(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="cust5@test.com")
    agent = make_user(db_session, role=UserRole.AGENT, email="ag3@test.com")
    h_cust = auth_headers(client, "cust5@test.com")
    h_agent = auth_headers(client, "ag3@test.com")

    ticket_id = create_ticket(client, h_cust).json()["id"]
    resp = client.patch(f"/api/v1/tickets/{ticket_id}", json={"assigned_agent_id": str(agent.id)}, headers=h_agent)
    assert resp.status_code == 200
    assert resp.json()["assigned_agent"]["id"] == str(agent.id)

    unread = client.get("/api/v1/notifications/unread-count", headers=h_agent).json()
    assert unread["unread_count"] == 1
