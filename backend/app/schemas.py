from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

DEPARTMENTS = [
    "Emergency",
    "General Medicine",
    "Cardiology",
    "Neurology",
    "Orthopedics",
    "Dermatology",
    "Radiology",
]

EMAIL_PATTERN = r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$"
REQUIRED_EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
PHONE_PATTERN = r"^$|^[0-9+()\-. ]{7,20}$"


class LoginRequest(BaseModel):
    role: Literal["doctor", "patient"]
    email: str = Field(min_length=3, max_length=120, pattern=REQUIRED_EMAIL_PATTERN)
    password: str = Field(min_length=1, max_length=256)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower() if isinstance(value, str) else value


class DoctorRegister(BaseModel):
    role: Literal["doctor"] = "doctor"
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=3, max_length=120, pattern=REQUIRED_EMAIL_PATTERN)
    password: str = Field(min_length=6, max_length=256)
    department: str
    title: str = Field(min_length=2, max_length=80)

    @field_validator("name", "title", mode="before")
    @classmethod
    def strip_text(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("name", "title")
    @classmethod
    def not_blank(cls, value):
        if not value:
            raise ValueError("cannot be empty")
        return value

    @field_validator("department")
    @classmethod
    def known_department(cls, value):
        if value not in DEPARTMENTS:
            raise ValueError("is not a department")
        return value


class PatientRegister(BaseModel):
    role: Literal["patient"] = "patient"
    first_name: str = Field(min_length=1, max_length=80)
    last_name: str = Field(min_length=1, max_length=80)
    email: str = Field(min_length=3, max_length=120, pattern=REQUIRED_EMAIL_PATTERN)
    password: str = Field(min_length=6, max_length=256)
    date_of_birth: date
    sex: str
    phone: str = Field(default="", pattern=PHONE_PATTERN)
    address: str = Field(default="", max_length=200)

    @field_validator("first_name", "last_name", "phone", "address", mode="before")
    @classmethod
    def strip_fields(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("first_name", "last_name")
    @classmethod
    def not_blank(cls, value):
        if not value:
            raise ValueError("cannot be empty")
        return value

    @field_validator("date_of_birth")
    @classmethod
    def not_in_future(cls, value):
        if value > date.today():
            raise ValueError("cannot be in the future")
        return value

    @field_validator("sex")
    @classmethod
    def known_sex(cls, value):
        if value not in ("Female", "Male", "Other"):
            raise ValueError("must be Female, Male or Other")
        return value


class PatientCreate(BaseModel):
    first_name: str = Field(min_length=1, max_length=80)
    last_name: str = Field(min_length=1, max_length=80)
    date_of_birth: date
    sex: str
    phone: str = Field(default="", pattern=PHONE_PATTERN)
    email: str = Field(default="", max_length=120, pattern=EMAIL_PATTERN)
    address: str = Field(default="", max_length=200)

    @field_validator("first_name", "last_name", "phone", "email", "address", mode="before")
    @classmethod
    def strip(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("first_name", "last_name")
    @classmethod
    def not_blank(cls, value):
        if not value:
            raise ValueError("cannot be empty")
        return value

    @field_validator("date_of_birth")
    @classmethod
    def not_in_future(cls, value):
        if value > date.today():
            raise ValueError("cannot be in the future")
        return value

    @field_validator("sex")
    @classmethod
    def known_sex(cls, value):
        if value not in ("Female", "Male", "Other"):
            raise ValueError("must be Female, Male or Other")
        return value


class DiagnosisCreate(BaseModel):
    code: str = Field(default="", max_length=20)
    description: str = Field(min_length=1)


class PrescriptionCreate(BaseModel):
    medication: str = Field(min_length=1, max_length=120)
    dosage: str = Field(min_length=1, max_length=80)
    frequency: str = Field(min_length=1, max_length=80)
    duration: str = Field(default="", max_length=80)


class ReferralCreate(BaseModel):
    department: str
    reason: str = Field(min_length=1)

    @field_validator("department")
    @classmethod
    def known_department(cls, value):
        if value not in DEPARTMENTS:
            raise ValueError("is not a department")
        return value


class EncounterCreate(BaseModel):
    symptoms: str = Field(min_length=3)
    notes: str = ""
    diagnoses: list[DiagnosisCreate] = Field(default=[], max_length=5)
    prescriptions: list[PrescriptionCreate] = Field(default=[], max_length=5)
    referrals: list[ReferralCreate] = Field(default=[], max_length=3)

    @model_validator(mode="before")
    @classmethod
    def strip_text(cls, data):
        # spaces only should count as empty
        if isinstance(data, dict):
            for key in ("symptoms", "notes"):
                if isinstance(data.get(key), str):
                    data[key] = data[key].strip()
        return data
