from app.models.enums import UserRole
from tests.conftest import auth_headers, make_user


def test_search_finds_ticket_for_owner_only(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="s1@test.com")
    make_user(db_session, role=UserRole.CUSTOMER, email="s2@test.com")
    h1 = auth_headers(client, "s1@test.com")
    h2 = auth_headers(client, "s2@test.com")

    client.post(
        "/api/v1/tickets",
        json={"subject": "Unique widget explosion issue", "description": "desc", "priority": "LOW", "category": "OTHER"},
        headers=h1,
    )

    resp1 = client.get("/api/v1/search", params={"q": "widget explosion"}, headers=h1)
    assert any(t["title"] == "Unique widget explosion issue" for t in resp1.json()["tickets"])

    resp2 = client.get("/api/v1/search", params={"q": "widget explosion"}, headers=h2)
    assert not any(t["title"] == "Unique widget explosion issue" for t in resp2.json()["tickets"])


def test_customer_cannot_list_customers_endpoint(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="s3@test.com")
    headers = auth_headers(client, "s3@test.com")
    resp = client.get("/api/v1/customers", headers=headers)
    assert resp.status_code == 403


def test_only_admin_can_create_agent(client, db_session):
    make_user(db_session, role=UserRole.AGENT, email="s4@test.com")
    headers = auth_headers(client, "s4@test.com")
    resp = client.post("/api/v1/agents", json={"email": "newagent@test.com", "password": "Password123!", "full_name": "New Agent"}, headers=headers)
    assert resp.status_code == 403

    make_user(db_session, role=UserRole.ADMIN, email="admin@test.com")
    admin_headers = auth_headers(client, "admin@test.com")
    resp2 = client.post("/api/v1/agents", json={"email": "newagent@test.com", "password": "Password123!", "full_name": "New Agent"}, headers=admin_headers)
    assert resp2.status_code == 201


def test_analytics_requires_staff(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="s5@test.com")
    headers = auth_headers(client, "s5@test.com")
    resp = client.get("/api/v1/analytics", headers=headers)
    assert resp.status_code == 403
