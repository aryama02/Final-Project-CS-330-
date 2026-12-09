import os
import secrets
from dataclasses import dataclass
from typing import Optional

from authlib.integrations.starlette_client import OAuth, OAuthError
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import get_db
from .models import Doctor, Patient, User, utcnow
from .schemas import DevLogin

router = APIRouter(prefix="/auth")
DEV_AUTH_PASSWORD = os.getenv("DEV_AUTH_PASSWORD", "")
DEV_AUTH_ENABLED = (
    os.getenv("DEV_AUTH_ENABLED") == "1"
    and bool(DEV_AUTH_PASSWORD)
    and os.getenv("HTTPS_ONLY") != "1"
)

oauth = OAuth()
oauth.register(
    name="google",
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_id=os.getenv("GOOGLE_CLIENT_ID", ""),
    client_secret=os.getenv("GOOGLE_CLIENT_SECRET", ""),
    client_kwargs={"scope": "openid email profile"},
)


@dataclass
class Viewer:
    """The logged in user and the role they logged in as"""

    user: User
    role: str
    doctor: Optional[Doctor] = None
    patient: Optional[Patient] = None


@router.get("/login")
async def login(request: Request, role: str = "doctor"):
    """Send the user to Google"""
    if role not in ("doctor", "patient"):
        raise HTTPException(status_code=400, detail="Role must be doctor or patient")
    request.session["login_as"] = role
    return await oauth.google.authorize_redirect(request, request.url_for("callback"))


@router.get("/config")
def auth_config(db: Session = Depends(get_db)):
    doctors = []
    if DEV_AUTH_ENABLED:
        doctors = [
            {"email": doctor.email, "name": doctor.name, "department": doctor.department}
            for doctor in db.scalars(select(Doctor).order_by(Doctor.name))
        ]
    return {"devLoginEnabled": DEV_AUTH_ENABLED, "doctors": doctors}


@router.post("/dev-login")
def dev_login(payload: DevLogin, request: Request, db: Session = Depends(get_db)):
    if not DEV_AUTH_ENABLED:
        raise HTTPException(status_code=404, detail="Not found")

    if payload.role == "doctor":
        password_matches = secrets.compare_digest(payload.password, DEV_AUTH_PASSWORD)
        profile = db.scalar(select(Doctor).where(Doctor.email == payload.email))
        if not password_matches or profile is None:
            raise HTTPException(status_code=401, detail="Invalid doctor email or demo password")
    else:
        profile = db.scalar(select(Patient).order_by(Patient.patient_number))
    if profile is None:
        raise HTTPException(status_code=503, detail="No sample account is available")

    user = db.scalar(select(User).where(User.email == profile.email))
    if user is None:
        name = profile.name if payload.role == "doctor" else f"{profile.first_name} {profile.last_name}"
        user = User(email=profile.email, name=name)
        db.add(user)
        db.flush()
    user.last_login = utcnow()
    profile.user_id = user.id
    db.commit()

    request.session.clear()
    request.session["user_id"] = user.id
    request.session["role"] = payload.role
    return {"ok": True}


@router.get("/callback")
async def callback(request: Request, db: Session = Depends(get_db)):
    """Google sends the user back here"""
    try:
        token = await oauth.google.authorize_access_token(request)
    except OAuthError:
        return RedirectResponse("/?error=login-failed")

    info = token["userinfo"]
    email = info["email"].lower()
    role = request.session.pop("login_as", "doctor")

    # only people already in the hospital records can log in
    if role == "doctor":
        profile = db.scalar(select(Doctor).where(Doctor.email == email))
    else:
        profile = db.scalar(select(Patient).where(Patient.email == email))
    if profile is None:
        return RedirectResponse(f"/?error=not-a-{role}")

    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(email=email, name=info.get("name", email))
        db.add(user)
    user.picture = info.get("picture", "")
    user.last_login = utcnow()
    db.flush()
    profile.user_id = user.id

    # keep the profile name the same as the google account
    if role == "doctor":
        profile.name = f"Dr. {user.name}"
    elif info.get("given_name") and info.get("family_name"):
        profile.first_name, profile.last_name = info["given_name"], info["family_name"]
    db.commit()

    request.session["user_id"] = user.id
    request.session["role"] = role
    return RedirectResponse("/")


@router.get("/logout")
def logout(request: Request):
    request.session.clear()
    return RedirectResponse("/")


def get_viewer(request: Request, db: Session = Depends(get_db)) -> Viewer:
    """Logged in user, or 401"""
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
    """Logged in doctor, or 403"""
    if viewer.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can do this")
    return viewer
