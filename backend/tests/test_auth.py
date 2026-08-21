from tests.conftest import auth_headers, make_user
from app.models.enums import UserRole


def test_register_creates_customer(client):
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": "new@customer.com", "password": "Password123!", "full_name": "New Customer", "company": "Acme"},
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["user"]["role"] == "CUSTOMER"
    assert "access_token" in body


def test_register_duplicate_email_rejected(client):
    payload = {"email": "dupe@customer.com", "password": "Password123!", "full_name": "Dupe"}
    assert client.post("/api/v1/auth/register", json=payload).status_code == 201
    resp = client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 409


def test_login_success(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="login@test.com")
    resp = client.post("/api/v1/auth/login", json={"email": "login@test.com", "password": "Password123!"})
    assert resp.status_code == 200
    assert resp.json()["user"]["email"] == "login@test.com"


def test_login_wrong_password(client, db_session):
    make_user(db_session, role=UserRole.CUSTOMER, email="wrongpw@test.com")
    resp = client.post("/api/v1/auth/login", json={"email": "wrongpw@test.com", "password": "WrongPass1!"})
    assert resp.status_code == 401


def test_protected_route_requires_token(client):
    resp = client.get("/api/v1/tickets")
    assert resp.status_code == 401


def test_inactive_user_cannot_login(client, db_session):
    user = make_user(db_session, role=UserRole.CUSTOMER, email="inactive@test.com")
    user.is_active = False
    db_session.commit()
    resp = client.post("/api/v1/auth/login", json={"email": "inactive@test.com", "password": "Password123!"})
    assert resp.status_code == 401
