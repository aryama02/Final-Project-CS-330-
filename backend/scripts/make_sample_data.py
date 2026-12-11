"""Make fake doctors, patients and visits as csv files in backend/data"""

import csv
import random
from datetime import date, datetime, time, timedelta
from pathlib import Path

from faker import Faker

DATA = Path(__file__).parents[1] / "data"

# department, title, how many doctors
STAFF = [
    ("Emergency", "Emergency Physician", 2),
    ("General Medicine", "General Practitioner", 2),
    ("Cardiology", "Cardiologist", 2),
    ("Neurology", "Neurologist", 1),
    ("Orthopedics", "Orthopedic Surgeon", 1),
    ("Dermatology", "Dermatologist", 1),
    ("Radiology", "Radiologist", 1),
]

# symptoms, icd-10 code, diagnosis, medication, dosage, frequency, duration, referral, referral reason
VISITS = {
    "Emergency": [
        ("Chest pain and shortness of breath", "R07.9", "Chest pain, unspecified",
         "Aspirin", "81 mg", "Once daily", "30 days", "Cardiology", "Check heart after chest pain"),
        ("Fell on the stairs, swollen ankle", "S93.4", "Sprain of ankle",
         "Ibuprofen", "400 mg", "Every 8 hours", "7 days", "Radiology", "X-ray to rule out fracture"),
        ("Sudden severe headache and blurred vision", "R51.9", "Headache, unspecified",
         "Acetaminophen", "500 mg", "Every 6 hours", "3 days", "Neurology", "Follow up on severe headache"),
        ("Fell on outstretched hand, wrist pain", "S52.5", "Fracture of lower end of radius",
         "Ibuprofen", "400 mg", "Every 8 hours", "10 days", "Orthopedics", "Cast and follow up for wrist"),
        ("Stomach pain since last night", "R10.9", "Unspecified abdominal pain",
         "", "", "", "", "", ""),
    ],
    "General Medicine": [
        ("Sore throat, runny nose, mild fever", "J06.9", "Acute upper respiratory infection",
         "Acetaminophen", "500 mg", "Every 6 hours", "5 days", "", ""),
        ("Routine check, high blood pressure reading", "I10", "Essential hypertension",
         "Lisinopril", "10 mg", "Once daily", "90 days", "Cardiology", "Blood pressure not controlled"),
        ("Tired all the time, thirsty, frequent urination", "E11.9", "Type 2 diabetes without complications",
         "Metformin", "500 mg", "Twice daily", "90 days", "", ""),
        ("Burning in chest after meals", "K21.9", "Gastro-esophageal reflux disease",
         "Omeprazole", "20 mg", "Once daily", "30 days", "", ""),
        ("Wheezing and short of breath when running", "J45.909", "Asthma, uncomplicated",
         "Albuterol inhaler", "2 puffs", "As needed", "90 days", "", ""),
        ("Itchy red rash on both arms", "L20.9", "Atopic dermatitis",
         "", "", "", "", "Dermatology", "Rash not improving"),
    ],
    "Cardiology": [
        ("Follow up after chest pain, ECG done", "I48.91", "Atrial fibrillation",
         "Apixaban", "5 mg", "Twice daily", "180 days", "", ""),
        ("Blood pressure still high at home", "I10", "Essential hypertension",
         "Metoprolol", "25 mg", "Twice daily", "90 days", "", ""),
        ("Heart palpitations at night", "R00.2", "Palpitations",
         "", "", "", "", "Radiology", "Chest imaging before stress test"),
    ],
    "Neurology": [
        ("Headaches twice a week with light sensitivity", "G43.9", "Migraine, unspecified",
         "Sumatriptan", "50 mg", "As needed", "60 days", "", ""),
        ("Short episode of shaking and confusion", "G40.9", "Epilepsy, unspecified",
         "Levetiracetam", "500 mg", "Twice daily", "180 days", "", ""),
    ],
    "Orthopedics": [
        ("Wrist cast check, pain is less", "S52.5", "Fracture of lower end of radius",
         "", "", "", "", "", ""),
        ("Knee pain when climbing stairs", "M17.9", "Osteoarthritis of knee",
         "Ibuprofen", "400 mg", "Every 8 hours", "14 days", "Radiology", "Knee X-ray"),
        ("Lower back pain after lifting", "M54.50", "Low back pain",
         "Acetaminophen", "500 mg", "Every 6 hours", "7 days", "", ""),
    ],
    "Dermatology": [
        ("Rash on arms still itchy", "L20.9", "Atopic dermatitis",
         "Hydrocortisone cream 1%", "Thin layer", "Twice daily", "14 days", "", ""),
        ("Acne on face and back", "L70.0", "Acne vulgaris",
         "Doxycycline", "100 mg", "Twice daily", "60 days", "", ""),
    ],
    "Radiology": [
        ("Chest X-ray after cough and fever", "J18.9", "Pneumonia, unspecified organism",
         "Amoxicillin", "500 mg", "Three times daily", "7 days", "", ""),
        ("Ankle X-ray, no fracture seen", "S93.4", "Sprain of ankle",
         "", "", "", "", "", ""),
        ("Knee X-ray shows narrowed joint space", "M17.9", "Osteoarthritis of knee",
         "", "", "", "", "Orthopedics", "Review X-ray result"),
    ],
}


def write(name, rows):
    with open(DATA / name, "w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)


def main():
    fake = Faker("en_US")
    Faker.seed(330)
    random.seed(330)
    DATA.mkdir(exist_ok=True)

    doctors = []
    for department, title, count in STAFF:
        for _ in range(count):
            first, last = fake.first_name(), fake.last_name()
            doctors.append({
                "email": f"{first[0]}{last}@norsecare.example".lower(),
                "name": f"Dr. {first} {last}",
                "department": department,
                "title": title,
            })

    patients = []
    for number in range(1, 51):
        sex = random.choice(["Female", "Male"])
        first = fake.first_name_female() if sex == "Female" else fake.first_name_male()
        last = fake.last_name()
        patients.append({
            "patient_number": f"MC-{number:06d}",
            "first_name": first,
            "last_name": last,
            "date_of_birth": fake.date_of_birth(minimum_age=18, maximum_age=90).isoformat(),
            "sex": sex,
            "phone": fake.numerify("563-###-####"),
            "email": f"{first}.{last}@example.com".lower(),
            "address": fake.address().replace("\n", ", "),
        })

    visits = []
    for patient in patients:
        # start in emergency or general medicine, then follow the referrals
        department = random.choice(["Emergency", "General Medicine"])
        day = fake.date_between(date(2021, 1, 1), date(2025, 6, 1))
        for _ in range(random.randint(2, 5)):
            visit = random.choice(VISITS[department])
            doctor = random.choice([d for d in doctors if d["department"] == department])
            when = datetime.combine(day, time(random.randint(8, 17), random.choice([0, 15, 30, 45])))
            symptoms, code, diagnosis, med, dosage, freq, duration, referral, reason = visit
            visits.append({
                "patient_number": patient["patient_number"],
                "doctor_email": doctor["email"],
                "occurred_at": when.isoformat(),
                "department": department,
                "symptoms": symptoms,
                "diagnosis_code": code,
                "diagnosis": diagnosis,
                "medication": med,
                "dosage": dosage,
                "frequency": freq,
                "duration": duration,
                "referral_department": referral,
                "referral_reason": reason,
            })
            department = referral or random.choice(["General Medicine", department])
            day += timedelta(days=random.randint(7, 400))
            if day > date(2026, 11, 30):
                break

    write("doctors.csv", doctors)
    write("patients.csv", patients)
    write("visits.csv", visits)
    write("doctor_accounts.csv", [
        {"name": d["name"], "email": d["email"], "password": "norsecare123"} for d in doctors
    ])
    write("patient_accounts.csv", [
        {"name": f"{p['first_name']} {p['last_name']}", "email": p["email"], "password": "norsecare123"}
        for p in patients
    ])
    print(f"{len(doctors)} doctors, {len(patients)} patients, {len(visits)} visits")


if __name__ == "__main__":
    main()
