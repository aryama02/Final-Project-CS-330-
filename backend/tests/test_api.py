import os

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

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


def test_doctor_search_by_patient_number(client):
    log_in_as("doctor")
    found = client.get("/api/patients", params={"q": "MC-000007"}).json()
    assert [p["patientNumber"] for p in found] == ["MC-000007"]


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
