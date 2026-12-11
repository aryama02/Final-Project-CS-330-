import csv
import os
import shutil
from datetime import date

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app import seed
from app.auth import Viewer, get_viewer
from app.database import SessionLocal
from app.main import app
from app.models import Doctor, Patient, User


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def temp_data_dir(tmp_path, monkeypatch):
    shutil.copytree(seed.DATA, tmp_path / "data")
    monkeypatch.setattr(seed, "DATA", tmp_path / "data")
    return tmp_path / "data"


def log_in_as(role, number=0):
    """Pretend someone is logged in for API unit tests."""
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
        doc = db.scalar(select(Doctor).limit(1))
        assert doc.email.endswith("@norsecare.example")


def test_login_required(client):
    log_out()
    assert client.get("/api/patients").status_code == 401
    assert client.get("/api/me").json()["detail"] == "Please log in"


def test_auth_config_disables_google_auth(client):
    config = client.get("/auth/config").json()
    assert config["googleAuthEnabled"] is False
    assert "Cardiology" in config["departments"]


def test_doctor_login_with_seeded_account(client):
    log_out()
    bad = client.post("/auth/login", json={
        "role": "doctor",
        "email": "swilliamson@norsecare.example",
        "password": "wrong-password",
    })
    assert bad.status_code == 401

    wrong_role = client.post("/auth/login", json={
        "role": "patient",
        "email": "swilliamson@norsecare.example",
        "password": "norsecare123",
    })
    assert wrong_role.status_code == 401

    good = client.post("/auth/login", json={
        "role": "doctor",
        "email": "swilliamson@norsecare.example",
        "password": "norsecare123",
    })
    assert good.status_code == 200
    assert client.get("/api/me").json()["role"] == "doctor"
    client.get("/auth/logout")


def test_patient_login_is_limited_to_own_record(client):
    log_out()
    response = client.post("/auth/login", json={
        "role": "patient",
        "email": "nicole.harmon@example.com",
        "password": "norsecare123",
    })
    assert response.status_code == 200
    me = client.get("/api/me").json()
    assert me["role"] == "patient"
    assert client.get(f"/api/patients/{me['patientId']}").status_code == 200
    assert client.get("/api/patients").status_code == 403
    client.get("/auth/logout")


def test_doctor_registration_writes_separate_csv_and_logs_in(client, temp_data_dir):
    log_out()
    response = client.post("/auth/register", json={
        "role": "doctor",
        "name": "Astrid Lindqvist",
        "email": "alindqvist@norsecare.example",
        "password": "sea-blue-password",
        "department": "Cardiology",
        "title": "Cardiologist",
    })
    assert response.status_code == 201
    me = client.get("/api/me").json()
    assert me["role"] == "doctor"
    assert me["doctor"]["name"] == "Dr. Astrid Lindqvist"
    assert me["doctor"]["department"] == "Cardiology"

    with open(temp_data_dir / "doctor_accounts.csv", newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    assert any(
        r["email"] == "alindqvist@norsecare.example"
        and r["name"] == "Dr. Astrid Lindqvist"
        and r["password"] == "sea-blue-password"
        for r in rows
    )

    # Duplicate email is rejected
    dup = client.post("/auth/register", json={
        "role": "doctor",
        "name": "Astrid Lindqvist",
        "email": "alindqvist@norsecare.example",
        "password": "sea-blue-password",
        "department": "Cardiology",
        "title": "Cardiologist",
    })
    assert dup.status_code == 409

    # Log out and log back in using new credentials
    client.get("/auth/logout")
    relogin = client.post("/auth/login", json={
        "role": "doctor",
        "email": "alindqvist@norsecare.example",
        "password": "sea-blue-password",
    })
    assert relogin.status_code == 200
    client.get("/auth/logout")


def test_patient_registration_writes_separate_csv_and_logs_in(client, temp_data_dir):
    log_out()
    response = client.post("/auth/register", json={
        "role": "patient",
        "first_name": "Freya",
        "last_name": "Solberg",
        "email": "freya.solberg@example.com",
        "password": "patient-password-1",
        "date_of_birth": "1994-06-15",
        "sex": "Female",
        "phone": "563-555-0199",
        "address": "120 Harbor Way, Duluth, MN",
    })
    assert response.status_code == 201
    me = client.get("/api/me").json()
    assert me["role"] == "patient"
    assert client.get(f"/api/patients/{me['patientId']}").status_code == 200
    assert client.get("/api/patients").status_code == 403

    with open(temp_data_dir / "patient_accounts.csv", newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    assert any(
        r["email"] == "freya.solberg@example.com"
        and r["name"] == "Freya Solberg"
        and r["password"] == "patient-password-1"
        for r in rows
    )

    client.get("/auth/logout")
    relogin = client.post("/auth/login", json={
        "role": "patient",
        "email": "freya.solberg@example.com",
        "password": "patient-password-1",
    })
    assert relogin.status_code == 200
    client.get("/auth/logout")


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
