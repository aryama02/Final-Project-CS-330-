import hmac
from dataclasses import dataclass
from typing import Annotated, Optional, Union

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import get_db
from .models import Doctor, Patient, User, utcnow
from .schemas import DEPARTMENTS, DoctorRegister, LoginRequest, PatientRegister
from .seed import (
    append_doctor_csv,
    append_patient_csv,
    find_csv_account,
    hash_password,
    next_patient_number,
    verify_password,
)

router = APIRouter(prefix="/auth")

# Google OAuth is hashed out (disabled) for now so the app focuses on direct
# email/password login and role-based account registration backed by CSV + DB.
#
# from authlib.integrations.starlette_client import OAuth, OAuthError
# oauth = OAuth()
# oauth.register(
#     name="google",
#     server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
#     client_id=os.getenv("GOOGLE_CLIENT_ID", ""),
#     client_secret=os.getenv("GOOGLE_CLIENT_SECRET", ""),
#     client_kwargs={"scope": "openid email profile"},
# )

RegisterPayload = Annotated[Union[DoctorRegister, PatientRegister], Field(discriminator="role")]


@dataclass
class Viewer:
    """The logged in user and the role they logged in as."""

    user: User
    role: str
    doctor: Optional[Doctor] = None
    patient: Optional[Patient] = None


@router.get("/config")
def auth_config():
    return {
        "departments": DEPARTMENTS,
        "googleAuthEnabled": False,
        "sampleDoctorEmail": "swilliamson@norsecare.example",
        "samplePatientEmail": "nicole.harmon@example.com",
    }


@router.post("/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    if payload.role == "doctor":
        profile = db.scalar(select(Doctor).where(Doctor.email == payload.email))
    else:
        profile = db.scalar(select(Patient).where(Patient.email == payload.email))

    if profile is None:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user = db.get(User, profile.user_id) if profile.user_id else db.scalar(select(User).where(User.email == payload.email))

    authenticated = False
    if user is not None and user.password_hash:
        authenticated = verify_password(payload.password, user.password_hash)

    if not authenticated:
        csv_row = find_csv_account(payload.role, payload.email)
        if csv_row and hmac.compare_digest(csv_row.get("password", ""), payload.password):
            authenticated = True
            if user is None:
                name = profile.name if payload.role == "doctor" else f"{profile.first_name} {profile.last_name}"
                user = User(email=payload.email, name=name, password_hash=hash_password(payload.password))
                db.add(user)
                db.flush()
            else:
                user.password_hash = hash_password(payload.password)

    if not authenticated or user is None:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user.last_login = utcnow()
    profile.user_id = user.id
    db.commit()

    request.session.clear()
    request.session["user_id"] = user.id
    request.session["role"] = payload.role
    return {"ok": True, "role": payload.role, "name": user.name}


@router.post("/register", status_code=201)
def register(payload: RegisterPayload, request: Request, db: Session = Depends(get_db)):
    existing_user = db.scalar(select(User).where(User.email == payload.email))
    if existing_user is not None:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    if payload.role == "doctor":
        if db.scalar(select(Doctor).where(Doctor.email == payload.email)) is not None:
            raise HTTPException(status_code=409, detail="A doctor account with this email already exists")

        display_name = payload.name if payload.name.lower().startswith("dr.") else f"Dr. {payload.name}"
        user = User(
            email=payload.email,
            name=display_name,
            password_hash=hash_password(payload.password),
            last_login=utcnow(),
        )
        db.add(user)
        db.flush()

        doctor = Doctor(
            email=payload.email,
            name=display_name,
            department=payload.department,
            title=payload.title,
            user_id=user.id,
        )
        db.add(doctor)
        db.commit()

        append_doctor_csv(
            name=display_name,
            email=payload.email,
            password=payload.password,
            department=payload.department,
            title=payload.title,
        )
    else:
        existing_patient = db.scalar(select(Patient).where(Patient.email == payload.email))
        if existing_patient is not None and existing_patient.user_id is not None:
            raise HTTPException(status_code=409, detail="A patient account with this email already exists")

        full_name = f"{payload.first_name} {payload.last_name}"
        user = User(
            email=payload.email,
            name=full_name,
            password_hash=hash_password(payload.password),
            last_login=utcnow(),
        )
        db.add(user)
        db.flush()

        if existing_patient is not None:
            existing_patient.user_id = user.id
            patient = existing_patient
            db.commit()
        else:
            patient = Patient(
                patient_number=next_patient_number(db),
                first_name=payload.first_name,
                last_name=payload.last_name,
                date_of_birth=payload.date_of_birth,
                sex=payload.sex,
                phone=payload.phone,
                email=payload.email,
                address=payload.address,
                user_id=user.id,
            )
            db.add(patient)
            db.commit()

        append_patient_csv(
            name=full_name,
            email=payload.email,
            password=payload.password,
            patient_number=patient.patient_number,
            first_name=patient.first_name,
            last_name=patient.last_name,
            date_of_birth=patient.date_of_birth.isoformat(),
            sex=patient.sex,
            phone=patient.phone,
            address=patient.address,
        )

    request.session.clear()
    request.session["user_id"] = user.id
    request.session["role"] = payload.role
    return {"ok": True, "role": payload.role, "name": user.name}


@router.get("/logout")
def logout(request: Request):
    request.session.clear()
    return RedirectResponse("/")


def get_viewer(request: Request, db: Session = Depends(get_db)) -> Viewer:
    """Logged in user, or 401."""
    user = db.get(User, request.session.get("user_id", ""))
    if user is None:
        raise HTTPException(status_code=401, detail="Please log in")
    role = request.session.get("role")
    if role == "doctor":
        doctor = db.scalar(select(Doctor).where(Doctor.user_id == user.id))
        if doctor:
            return Viewer(user, role, doctor=doctor)
    if role == "patient":
        patient = db.scalar(select(Patient).where(Patient.user_id == user.id))
        if patient:
            return Viewer(user, role, patient=patient)
    raise HTTPException(status_code=401, detail="Please log in")


def get_doctor(viewer: Viewer = Depends(get_viewer)) -> Viewer:
    """Logged in doctor, or 403."""
    if viewer.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can do this")
    return viewer
