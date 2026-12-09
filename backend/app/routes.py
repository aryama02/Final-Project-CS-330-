from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .auth import Viewer, get_doctor, get_viewer
from .database import get_db
from .models import AuditLog, Diagnosis, Encounter, Patient, Prescription, Referral
from .schemas import DEPARTMENTS, EncounterCreate, PatientCreate

router = APIRouter(prefix="/api")


def audit(db: Session, viewer: Viewer, action: str, entity_type: str, entity_id: str):
    db.add(AuditLog(user_id=viewer.user.id, action=action, entity_type=entity_type, entity_id=entity_id))


def patient_summary(patient: Patient, visit_count: int = 0) -> dict:
    today = date.today()
    age = today.year - patient.date_of_birth.year
    if (today.month, today.day) < (patient.date_of_birth.month, patient.date_of_birth.day):
        age -= 1
    return {
        "id": patient.id,
        "patientNumber": patient.patient_number,
        "firstName": patient.first_name,
        "lastName": patient.last_name,
        "dateOfBirth": patient.date_of_birth.isoformat(),
        "age": age,
        "sex": patient.sex,
        "phone": patient.phone,
        "address": patient.address,
        "visitCount": visit_count,
        "status": patient.status.value,
    }


def encounter_json(encounter: Encounter) -> dict:
    return {
        "id": encounter.id,
        # times are stored in utc, the Z lets the browser show local time
        "date": encounter.occurred_at.isoformat() + "Z",
        "department": encounter.department,
        "doctor": {"name": encounter.doctor.name, "title": encounter.doctor.title},
        "symptoms": encounter.symptoms,
        "notes": encounter.notes,
        "diagnoses": [{"code": d.code, "description": d.description} for d in encounter.diagnoses],
        "prescriptions": [
            {"medication": p.medication, "dosage": p.dosage, "frequency": p.frequency,
             "duration": p.duration, "status": p.status}
            for p in encounter.prescriptions
        ],
        "referrals": [{"department": r.department, "reason": r.reason, "status": r.status} for r in encounter.referrals],
    }


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/me")
def me(viewer: Viewer = Depends(get_viewer)):
    data = {"name": viewer.user.name, "email": viewer.user.email, "picture": viewer.user.picture, "role": viewer.role}
    if viewer.doctor:
        data["doctor"] = {"name": viewer.doctor.name, "title": viewer.doctor.title, "department": viewer.doctor.department}
    if viewer.patient:
        data["patientId"] = viewer.patient.id
    return data


@router.get("/departments")
def departments():
    return DEPARTMENTS


@router.get("/patients")
def list_patients(q: str = "", viewer: Viewer = Depends(get_doctor), db: Session = Depends(get_db)):
    visit_count = (
        select(func.count(Encounter.id))
        .where(Encounter.patient_id == Patient.id)
        .correlate(Patient)
        .scalar_subquery()
    )
    query = select(Patient, visit_count).order_by(Patient.last_name, Patient.first_name)
    q = q.strip()
    if q:
        pattern = f"%{q}%"
        full_name = Patient.first_name + " " + Patient.last_name
        reverse_name = Patient.last_name + " " + Patient.first_name
        query = query.where(or_(
            Patient.patient_number.ilike(pattern),
            full_name.ilike(pattern),
            reverse_name.ilike(pattern),
            Patient.phone.ilike(pattern),
        ))
    return [patient_summary(patient, count) for patient, count in db.execute(query.limit(100))]


@router.post("/patients", status_code=201)
def create_patient(payload: PatientCreate, viewer: Viewer = Depends(get_doctor), db: Session = Depends(get_db)):
    # one more than the highest number so far
    highest = db.scalar(select(func.max(Patient.patient_number))) or "MC-000000"
    patient = Patient(patient_number=f"MC-{int(highest[3:]) + 1:06d}", **payload.model_dump())
    db.add(patient)
    db.flush()
    audit(db, viewer, "create", "patient", patient.id)
    db.commit()
    return patient_summary(patient)


@router.get("/patients/{patient_id}")
def get_patient(patient_id: str, viewer: Viewer = Depends(get_viewer), db: Session = Depends(get_db)):
    # patients can only open their own record
    if viewer.role == "patient" and viewer.patient.id != patient_id:
        raise HTTPException(status_code=403, detail="You can only see your own record")

    patient = db.scalar(
        select(Patient)
        .where(Patient.id == patient_id)
        .options(selectinload(Patient.encounters).selectinload(Encounter.doctor),
                 selectinload(Patient.encounters).selectinload(Encounter.diagnoses),
                 selectinload(Patient.encounters).selectinload(Encounter.prescriptions),
                 selectinload(Patient.encounters).selectinload(Encounter.referrals))
    )
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found")

    audit(db, viewer, "view", "patient", patient.id)
    db.commit()
    return {
        **patient_summary(patient, len(patient.encounters)),
        "email": patient.email,
        "encounters": [encounter_json(e) for e in patient.encounters],
    }


@router.post("/patients/{patient_id}/encounters", status_code=201)
def create_encounter(patient_id: str, payload: EncounterCreate,
                     viewer: Viewer = Depends(get_doctor), db: Session = Depends(get_db)):
    patient = db.get(Patient, patient_id)
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found")

    doctor = viewer.doctor
    encounter = Encounter(patient_id=patient.id, doctor_id=doctor.id, department=doctor.department,
                          symptoms=payload.symptoms, notes=payload.notes)
    encounter.diagnoses = [Diagnosis(**d.model_dump()) for d in payload.diagnoses]
    encounter.prescriptions = [Prescription(**p.model_dump()) for p in payload.prescriptions]
    encounter.referrals = [Referral(**r.model_dump()) for r in payload.referrals]
    db.add(encounter)
    db.flush()
    audit(db, viewer, "create", "encounter", encounter.id)
    db.commit()
    db.refresh(encounter)
    return encounter_json(encounter)
