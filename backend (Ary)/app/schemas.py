from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class PatientCreate(BaseModel):
    first_name: str = Field(min_length=1, max_length=80)
    last_name: str = Field(min_length=1, max_length=80)
    date_of_birth: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    sex: str = Field(min_length=1, max_length=20)
    phone: str = ""
    email: str = ""
    status: str = "active"


class DiagnosisCreate(BaseModel):
    code: str = Field(min_length=1, max_length=20)
    description: str = Field(min_length=1)
    author: str = Field(min_length=1, max_length=120)
    department: str = Field(min_length=1, max_length=80)


class PrescriptionCreate(BaseModel):
    medication: str = Field(min_length=1, max_length=120)
    dosage: str = Field(min_length=1, max_length=80)
    frequency: str = Field(min_length=1, max_length=80)
    duration: str = Field(min_length=1, max_length=80)
    prescriber: str = Field(min_length=1, max_length=120)


class ReferralCreate(BaseModel):
    receiving_department: str = Field(min_length=1, max_length=80)
    reason: str = Field(min_length=1)
    referred_by: str = Field(min_length=1, max_length=120)


class EncounterCreate(BaseModel):
    department: str = Field(min_length=1, max_length=80)
    encounter_type: str = Field(min_length=1, max_length=40)
    author: str = Field(min_length=1, max_length=120)
    reason: str = Field(min_length=1)
    diagnoses: list[DiagnosisCreate] = []
    prescriptions: list[PrescriptionCreate] = []
    referrals: list[ReferralCreate] = []
