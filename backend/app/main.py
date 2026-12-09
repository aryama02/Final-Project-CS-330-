from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import or_
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .models import AuditLog, Diagnosis, Encounter, Patient, PatientStatus, Prescription, Referral
from .schemas import EncounterCreate, PatientCreate


Base.metadata.create_all(bind=engine)

app = FastAPI(title="MediCore API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def seed_demo_data():
    db = next(get_db())
    try:
        if db.query(Patient).count():
            return

        patient = Patient(
            patient_number="MC-000001",
            first_name="Daniel",
            last_name="Anderson",
            date_of_birth="1985-04-12",
            sex="Male",
            phone="555-0100",
            email="daniel@example.test",
        )
        db.add(patient)
        db.flush()

        emergency = Encounter(
            patient_id=patient.id,
            department="Emergency",
            encounter_type="Emergency",
            author="Dr. Maya Chen",
            reason="Chest discomfort and shortness of breath",
        )
        db.add(emergency)
        db.flush()
        db.add(Diagnosis(
            encounter_id=emergency.id,
            code="R07.9",
            description="Chest pain, unspecified",
            author="Dr. Maya Chen",
            department="Emergency",
        ))
        db.add(Prescription(
            encounter_id=emergency.id,
            medication="Aspirin",
            dosage="81 mg",
            frequency="Once daily",
            duration="30 days",
            prescriber="Dr. Maya Chen",
        ))
        db.add(Referral(
            encounter_id=emergency.id,
            receiving_department="Cardiology",
            reason="Evaluate persistent chest discomfort",
            referred_by="Dr. Maya Chen",
        ))

        second = Patient(
            patient_number="MC-000002",
            first_name="Grace",
            last_name="Kim",
            date_of_birth="1992-09-23",
            sex="Female",
            phone="555-0142",
            email="grace@example.test",
        )
        db.add(second)
        db.commit()
    finally:
        db.close()


def next_patient_number(db: Session) -> str:
    count = db.query(Patient).count()
    return f"MC-{count + 1:06d}"


def audit(db: Session, actor: str, action: str, entity_type: str, entity_id: str, details: str = ""):
    db.add(AuditLog(actor=actor, action=action, entity_type=entity_type, entity_id=entity_id, details=details))


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "medicore"}


@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db)):
    return {
        "patients": db.query(Patient).count(),
        "activePatients": db.query(Patient).filter(Patient.status == PatientStatus.ACTIVE).count(),
        "encounters": db.query(Encounter).count(),
        "pendingReferrals": db.query(Referral).filter(Referral.status == "pending").count(),
        "departments": 8,
    }


@app.get("/api/patients")
def list_patients(
    q: str = Query(default=""),
    status: str = Query(default=""),
    db: Session = Depends(get_db),
):
    query = db.query(Patient)
    if q:
        pattern = f"%{q}%"
        query = query.filter(or_(Patient.first_name.ilike(pattern), Patient.last_name.ilike(pattern), Patient.patient_number.ilike(pattern)))
    if status:
        query = query.filter(Patient.status == PatientStatus(status))
    patients = query.order_by(Patient.created_at.desc()).all()
    return [{"id": p.id, "patientNumber": p.patient_number, "firstName": p.first_name, "lastName": p.last_name,
             "dateOfBirth": p.date_of_birth, "sex": p.sex, "phone": p.phone, "status": p.status.value,
             "createdAt": p.created_at.isoformat()} for p in patients]


@app.post("/api/patients", status_code=201)
def create_patient(payload: PatientCreate, db: Session = Depends(get_db)):
    patient = Patient(
        patient_number=next_patient_number(db),
        first_name=payload.first_name.strip(),
        last_name=payload.last_name.strip(),
        date_of_birth=payload.date_of_birth,
        sex=payload.sex,
        phone=payload.phone,
        email=payload.email,
        status=PatientStatus(payload.status),
    )
    db.add(patient)
    db.flush()
    audit(db, "Receptionist", "register", "patient", patient.id, f"Registered {patient.first_name} {patient.last_name}")
    db.commit()
    db.refresh(patient)
    return {"id": patient.id, "patientNumber": patient.patient_number, "firstName": patient.first_name,
            "lastName": patient.last_name, "status": patient.status.value}


@app.get("/api/patients/{patient_id}")
def get_patient(patient_id: str, db: Session = Depends(get_db)):
    patient = db.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    audit(db, "Authorized User", "view", "patient", patient.id, "Viewed unified patient record")
    db.commit()

    timeline = []
    for encounter in sorted(patient.encounters, key=lambda item: item.occurred_at, reverse=True):
        for diagnosis in encounter.diagnoses:
            timeline.append({"id": diagnosis.id, "kind": "Diagnosis", "title": f"{diagnosis.code} - {diagnosis.description}",
                             "department": diagnosis.department, "author": diagnosis.author,
                             "date": encounter.occurred_at.isoformat(), "status": "active"})
        for prescription in encounter.prescriptions:
            timeline.append({"id": prescription.id, "kind": "Prescription",
                             "title": f"{prescription.medication} - {prescription.dosage}",
                             "department": encounter.department, "author": prescription.prescriber,
                             "date": encounter.occurred_at.isoformat(), "status": prescription.status,
                             "details": f"{prescription.frequency}, {prescription.duration}"})
        for referral in encounter.referrals:
            timeline.append({"id": referral.id, "kind": "Referral",
                             "title": f"Referral to {referral.receiving_department}",
                             "department": encounter.department, "author": referral.referred_by,
                             "date": encounter.occurred_at.isoformat(), "status": referral.status,
                             "details": referral.reason})
        timeline.append({"id": encounter.id, "kind": "Encounter", "title": encounter.reason,
                         "department": encounter.department, "author": encounter.author,
                         "date": encounter.occurred_at.isoformat(), "status": "completed"})

    timeline.sort(key=lambda item: item["date"], reverse=True)
    return {"id": patient.id, "patientNumber": patient.patient_number, "firstName": patient.first_name,
            "lastName": patient.last_name, "dateOfBirth": patient.date_of_birth, "sex": patient.sex,
            "phone": patient.phone, "email": patient.email, "status": patient.status.value,
            "timeline": timeline}


@app.post("/api/patients/{patient_id}/encounters", status_code=201)
def create_encounter(patient_id: str, payload: EncounterCreate, db: Session = Depends(get_db)):
    patient = db.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    encounter = Encounter(patient_id=patient.id, department=payload.department, encounter_type=payload.encounter_type,
                          author=payload.author, reason=payload.reason)
    db.add(encounter)
    db.flush()

    for item in payload.diagnoses:
        db.add(Diagnosis(encounter_id=encounter.id, code=item.code, description=item.description,
                         author=item.author, department=item.department))
    for item in payload.prescriptions:
        db.add(Prescription(encounter_id=encounter.id, medication=item.medication, dosage=item.dosage,
                            frequency=item.frequency, duration=item.duration, prescriber=item.prescriber))
    for item in payload.referrals:
        db.add(Referral(encounter_id=encounter.id, receiving_department=item.receiving_department,
                        reason=item.reason, referred_by=item.referred_by))

    audit(db, payload.author, "create", "encounter", encounter.id,
          f"{payload.department} encounter for {patient.patient_number}")
    db.commit()
    db.refresh(encounter)
    return {"id": encounter.id, "patientId": patient.id, "department": encounter.department,
            "encounterType": encounter.encounter_type, "reason": encounter.reason,
            "author": encounter.author, "occurredAt": encounter.occurred_at.isoformat()}


@app.get("/api/audit")
def audit_log(db: Session = Depends(get_db)):
    entries = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(100).all()
    return [{"id": entry.id, "actor": entry.actor, "action": entry.action, "entityType": entry.entity_type,
             "entityId": entry.entity_id, "details": entry.details, "createdAt": entry.created_at.isoformat()}
            for entry in entries]
