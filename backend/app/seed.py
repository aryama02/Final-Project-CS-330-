import csv
import os
from datetime import date, datetime
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Diagnosis, Doctor, Encounter, Patient, Prescription, Referral

DATA = Path(__file__).parents[1] / "data"


def read(name):
    with open(DATA / name, newline="") as file:
        return list(csv.DictReader(file))


def load_sample_data(db: Session):
    """Fill an empty database from the csv files"""
    if db.scalar(select(Doctor).limit(1)):
        return

    doctors = {}
    for row in read("doctors.csv"):
        doctors[row["email"]] = Doctor(**row)
    patients = {}
    for row in read("patients.csv"):
        row["date_of_birth"] = date.fromisoformat(row["date_of_birth"])
        patients[row["patient_number"]] = Patient(**row)
    db.add_all([*doctors.values(), *patients.values()])

    for row in read("visits.csv"):
        encounter = Encounter(
            patient=patients[row["patient_number"]],
            doctor=doctors[row["doctor_email"]],
            department=row["department"],
            symptoms=row["symptoms"],
            occurred_at=datetime.fromisoformat(row["occurred_at"]),
        )
        encounter.diagnoses = [Diagnosis(code=row["diagnosis_code"], description=row["diagnosis"])]
        if row["medication"]:
            encounter.prescriptions = [Prescription(medication=row["medication"], dosage=row["dosage"],
                                                    frequency=row["frequency"], duration=row["duration"])]
        if row["referral_department"]:
            encounter.referrals = [Referral(department=row["referral_department"], reason=row["referral_reason"],
                                            status="completed")]
        db.add(encounter)
    db.commit()


def link_demo_accounts(db: Session):
    """Let our own google accounts log in, one as a doctor and one as a patient"""
    doctor_email = os.getenv("DEMO_DOCTOR_EMAIL", "").strip().lower()
    if doctor_email and not db.scalar(select(Doctor).where(Doctor.email == doctor_email)):
        # the name comes from google on first login
        db.add(Doctor(email=doctor_email, name=doctor_email, department="General Medicine",
                      title="General Practitioner"))

    patient_email = os.getenv("DEMO_PATIENT_EMAIL", "").strip().lower()
    if patient_email and not db.scalar(select(Patient).where(Patient.email == patient_email)):
        # take over the first sample patient so there is history to show
        first = db.scalar(select(Patient).order_by(Patient.patient_number))
        if first:
            first.email = patient_email
    db.commit()
