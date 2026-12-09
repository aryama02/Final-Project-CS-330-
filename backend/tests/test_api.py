import os
from datetime import date

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app import auth
from app.auth import Viewer, get_viewer
from app.database import SessionLocal
from app.main import app
from app.models import Doctor, Patient, User


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def log_in_as(role, number=0):
    """Skip google and pretend someone is logged in"""
    with SessionLocal() as db:
        model = Doctor if role == "doctor" else Patient
        profile = db.scalars(select(model).order_by(model.email)).all()[number]
        user = User(email=profile.email, name="Test User")
        viewer = Viewer(user, role, **{role: profile})
    app.dependency_overrides[get_viewer] = lambda: viewer
    return profile


def log_out():
    app.dependency_overrides.clear()


def test_sample_data_loaded(client):
    with SessionLocal() as db:
        assert db.scalar(select(func.count(Doctor.id))) == 10
        assert db.scalar(select(func.count(Patient.id))) == 50


def test_login_required(client):
    log_out()
    assert client.get("/api/patients").status_code == 401
    assert client.get("/api/me").json()["detail"] == "Please log in"


def test_dev_login_is_disabled_unless_enabled(client, monkeypatch):
    log_out()
    monkeypatch.setattr(auth, "DEV_AUTH_ENABLED", False)
    assert client.get("/auth/config").json()["devLoginEnabled"] is False
    assert client.post("/auth/dev-login", json={"role": "doctor"}).status_code == 404


def test_dev_login_uses_a_seeded_account(client, monkeypatch):
    log_out()
    monkeypatch.setattr(auth, "DEV_AUTH_ENABLED", True)
    monkeypatch.setattr(auth, "DEV_AUTH_PASSWORD", "test-password")
    config = client.get("/auth/config").json()
    assert config["devLoginEnabled"] is True
    assert config["doctors"]
    email = config["doctors"][0]["email"]

    bad_password = client.post("/auth/dev-login", json={
        "role": "doctor", "email": email, "password": "wrong",
    })
    assert bad_password.status_code == 401
    response = client.post("/auth/dev-login", json={
        "role": "doctor", "email": email, "password": "test-password",
    })
    assert response.status_code == 200
    assert client.get("/api/me").json()["role"] == "doctor"
    log_out()


def test_dev_patient_login_is_limited_to_own_record(client, monkeypatch):
    log_out()
    monkeypatch.setattr(auth, "DEV_AUTH_ENABLED", True)
    monkeypatch.setattr(auth, "DEV_AUTH_PASSWORD", "test-password")
    response = client.post("/auth/dev-login", json={"role": "patient"})
    assert response.status_code == 200
    me = client.get("/api/me").json()
    assert me["role"] == "patient"
    assert client.get(f"/api/patients/{me['patientId']}").status_code == 200
    assert client.get("/api/patients").status_code == 403
    log_out()


def test_doctor_search_by_patient_number(client):
    log_in_as("doctor")
    found = client.get("/api/patients", params={"q": "MC-000007"}).json()
    assert [p["patientNumber"] for p in found] == ["MC-000007"]


def test_patient_directory_shows_demographics_and_prior_visits(client):
    log_in_as("doctor")
    patient = client.get("/api/patients", params={"q": "MC-000001"}).json()[0]
    born = date.fromisoformat(patient["dateOfBirth"])
    today = date.today()
    expected_age = today.year - born.year - ((today.month, today.day) < (born.month, born.day))

    assert patient["age"] == expected_age
    assert patient["address"]
    assert patient["phone"]

    record = client.get(f"/api/patients/{patient['id']}").json()
    assert patient["visitCount"] == len(record["encounters"])
    assert patient["visitCount"] > 0
    assert client.get("/api/patients", params={"q": patient["phone"]}).json()[0]["id"] == patient["id"]


def test_new_patient_validation(client):
    log_in_as("doctor")
    bad = client.post("/api/patients", json={"first_name": "Ann", "last_name": "Lee",
                                             "date_of_birth": "2999-01-01", "sex": "Female"})
    assert bad.status_code == 422
    assert "future" in bad.json()["detail"]

    good = client.post("/api/patients", json={"first_name": "Ann", "last_name": "Lee",
                                              "date_of_birth": "1990-01-01", "sex": "Female"})
    assert good.status_code == 201
    assert good.json()["patientNumber"] == "MC-000051"
    assert good.json()["visitCount"] == 0


def test_visit_shows_in_history(client):
    doctor = log_in_as("doctor", 3)
    patient_id = client.get("/api/patients", params={"q": "MC-000001"}).json()[0]["id"]
    response = client.post(f"/api/patients/{patient_id}/encounters", json={
        "symptoms": "Dizzy when standing up",
        "diagnoses": [{"code": "R42", "description": "Dizziness"}],
        "prescriptions": [{"medication": "Meclizine", "dosage": "25 mg", "frequency": "As needed"}],
        "referrals": [{"department": "Neurology", "reason": "Dizziness keeps coming back"}],
    })
    assert response.status_code == 201

    # a doctor from another department sees it, with who wrote it
    log_in_as("doctor", 8)
    latest = client.get(f"/api/patients/{patient_id}").json()["encounters"][0]
    assert latest["symptoms"] == "Dizzy when standing up"
    assert latest["doctor"]["name"] == doctor.name
    assert latest["department"] == doctor.department


def test_visit_validation(client):
    log_in_as("doctor")
    patient_id = client.get("/api/patients").json()[0]["id"]
    missing = client.post(f"/api/patients/{patient_id}/encounters", json={"symptoms": "  "})
    assert missing.status_code == 422
    bad_referral = client.post(f"/api/patients/{patient_id}/encounters", json={
        "symptoms": "Cough", "referrals": [{"department": "Bakery", "reason": "x"}]})
    assert bad_referral.status_code == 422
    assert client.post("/api/patients/nope/encounters", json={"symptoms": "Cough"}).status_code == 404


def test_patient_sees_only_own_record(client):
    patient = log_in_as("patient")
    assert client.get(f"/api/patients/{patient.id}").status_code == 200
    assert client.get("/api/patients").status_code == 403

    with SessionLocal() as db:
        other = db.scalar(select(Patient).where(Patient.id != patient.id))
    assert client.get(f"/api/patients/{other.id}").status_code == 403
    log_out()
