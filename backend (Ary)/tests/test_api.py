import os

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app


def setup_function():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


client = TestClient(app)


def test_health_and_dashboard():
    assert client.get("/api/health").json()["status"] == "ok"
    dashboard = client.get("/api/dashboard").json()
    assert dashboard["patients"] == 0


def test_unified_patient_flow():
    patient = client.post("/api/patients", json={
        "first_name": "Daniel",
        "last_name": "Anderson",
        "date_of_birth": "1985-04-12",
        "sex": "Male",
        "phone": "555-0100",
        "email": "daniel@example.test",
    })
    assert patient.status_code == 201
    patient_id = patient.json()["id"]

    encounter = client.post(f"/api/patients/{patient_id}/encounters", json={
        "department": "Emergency",
        "encounter_type": "Emergency",
        "author": "Dr. Maya Chen",
        "reason": "Chest discomfort",
        "diagnoses": [{"code": "R07.9", "description": "Chest pain, unspecified",
                       "author": "Dr. Maya Chen", "department": "Emergency"}],
        "prescriptions": [{"medication": "Aspirin", "dosage": "81 mg",
                           "frequency": "Once daily", "duration": "30 days",
                           "prescriber": "Dr. Maya Chen"}],
        "referrals": [{"receiving_department": "Cardiology", "reason": "Evaluate chest pain",
                       "referred_by": "Dr. Maya Chen"}],
    })
    assert encounter.status_code == 201

    record = client.get(f"/api/patients/{patient_id}")
    assert record.status_code == 200
    timeline = record.json()["timeline"]
    kinds = {item["kind"] for item in timeline}
    assert {"Encounter", "Diagnosis", "Prescription", "Referral"} == kinds
