import csv
import hashlib
import hmac
import secrets
import threading
from datetime import date, datetime
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Diagnosis, Doctor, Encounter, Patient, Prescription, Referral, User

DATA = Path(__file__).parents[1] / "data"
CSV_LOCK = threading.Lock()


def hash_password(password: str, salt: str | None = None) -> str:
    """Hash a password with PBKDF2-HMAC-SHA256 for database storage."""
    if salt is None:
        salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against a stored salt$digest string."""
    if "$" not in stored_hash:
        return False
    salt, expected = stored_hash.split("$", 1)
    candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return hmac.compare_digest(candidate, expected)


def read(name: str) -> list[dict[str, str]]:
    path = DATA / name
    if not path.exists():
        return []
    with open(path, newline="", encoding="utf-8") as file:
        return list(csv.DictReader(file))


def _append_csv_row(filename: str, fieldnames: list[str], row: dict[str, str]):
    path = DATA / filename
    with CSV_LOCK:
        path.parent.mkdir(parents=True, exist_ok=True)
        write_header = not path.exists() or path.stat().st_size == 0
        with open(path, "a", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=fieldnames)
            if write_header:
                writer.writeheader()
            writer.writerow(row)


def append_doctor_csv(name: str, email: str, password: str, department: str, title: str):
    """Store new doctor credentials in doctor_accounts.csv and profile in doctors.csv."""
    _append_csv_row("doctor_accounts.csv", ["name", "email", "password"], {
        "name": name,
        "email": email,
        "password": password,
    })
    _append_csv_row("doctors.csv", ["email", "name", "department", "title"], {
        "email": email,
        "name": name,
        "department": department,
        "title": title,
    })


def append_patient_csv(
    name: str,
    email: str,
    password: str,
    patient_number: str,
    first_name: str,
    last_name: str,
    date_of_birth: str,
    sex: str,
    phone: str,
    address: str,
):
    """Store new patient credentials in patient_accounts.csv and profile in patients.csv."""
    _append_csv_row("patient_accounts.csv", ["name", "email", "password"], {
        "name": name,
        "email": email,
        "password": password,
    })
    _append_csv_row(
        "patients.csv",
        ["patient_number", "first_name", "last_name", "date_of_birth", "sex", "phone", "email", "address"],
        {
            "patient_number": patient_number,
            "first_name": first_name,
            "last_name": last_name,
            "date_of_birth": date_of_birth,
            "sex": sex,
            "phone": phone,
            "email": email,
            "address": address,
        },
    )


def find_csv_account(role: str, email: str) -> dict[str, str] | None:
    """Look up a credential row from the role-specific accounts CSV."""
    filename = "doctor_accounts.csv" if role == "doctor" else "patient_accounts.csv"
    normalized = email.strip().lower()
    for row in read(filename):
        if row.get("email", "").strip().lower() == normalized:
            return row
    return None


def next_patient_number(db: Session) -> str:
    """Return the next sequential MC-XXXXXX patient number."""
    highest = db.scalar(select(func.max(Patient.patient_number))) or "MC-000000"
    return f"MC-{int(highest[3:]) + 1:06d}"


def load_sample_data(db: Session):
    """Fill an empty database from the CSV files, including credential accounts."""
    if db.scalar(select(Doctor).limit(1)):
        return

    doctors = {}
    for row in read("doctors.csv"):
        doctors[row["email"].lower()] = Doctor(**row)
    patients = {}
    for row in read("patients.csv"):
        row["date_of_birth"] = date.fromisoformat(row["date_of_birth"])
        patients[row["patient_number"]] = Patient(**row)
    db.add_all([*doctors.values(), *patients.values()])
    db.flush()

    patients_by_email = {p.email.lower(): p for p in patients.values() if p.email}

    # Seed user credentials from doctor_accounts.csv and patient_accounts.csv
    users_by_email: dict[str, User] = {}
    for row in read("doctor_accounts.csv"):
        email = row["email"].strip().lower()
        user = User(email=email, name=row["name"].strip(), password_hash=hash_password(row["password"]))
        users_by_email[email] = user
        db.add(user)
    db.flush()
    for email, doc in doctors.items():
        if email in users_by_email:
            doc.user_id = users_by_email[email].id

    for row in read("patient_accounts.csv"):
        email = row["email"].strip().lower()
        if email in users_by_email:
            user = users_by_email[email]
        else:
            user = User(email=email, name=row["name"].strip(), password_hash=hash_password(row["password"]))
            users_by_email[email] = user
            db.add(user)
            db.flush()
        if email in patients_by_email:
            patients_by_email[email].user_id = user.id

    for row in read("visits.csv"):
        encounter = Encounter(
            patient=patients[row["patient_number"]],
            doctor=doctors[row["doctor_email"].lower()],
            department=row["department"],
            symptoms=row["symptoms"],
            occurred_at=datetime.fromisoformat(row["occurred_at"]),
        )
        encounter.diagnoses = [Diagnosis(code=row["diagnosis_code"], description=row["diagnosis"])]
        if row["medication"]:
            encounter.prescriptions = [
                Prescription(
                    medication=row["medication"],
                    dosage=row["dosage"],
                    frequency=row["frequency"],
                    duration=row["duration"],
                )
            ]
        if row["referral_department"]:
            encounter.referrals = [
                Referral(
                    department=row["referral_department"],
                    reason=row["referral_reason"],
                    status="completed",
                )
            ]
        db.add(encounter)
    db.commit()
