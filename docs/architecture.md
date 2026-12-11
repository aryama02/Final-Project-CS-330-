# How Norse Care is put together

## Tables

| Table | What it holds |
|---|---|
| users | Registered user accounts (email, name, password hash) |
| doctors | Name, email, department and title. Linked to a user |
| patients | Patient ID like MC-000012, personal details, status. Linked to a user |
| encounters | One visit: patient, doctor, department, date, symptoms, notes |
| diagnoses | Diagnoses made during a visit |
| prescriptions | Medication, dosage, frequency and duration from a visit |
| referrals | Referral from a visit to another department |
| audit_logs | Which user viewed or created which record, and when |

A patient's history is their encounters joined with the doctor who wrote each one and the diagnoses, prescriptions and referrals from that visit.
Age is calculated from date of birth. The doctor directory shows contact details and whether a patient has previous visits, so staff can search for the existing patient ID before creating a new chart.

## Who can do what

- Doctors can list, search and register patients, open any record and add visits.
- Patients can only open their own record.
- Everything under `/api` needs a login, except `/api/health` and `/api/departments`.

## API

| Method | Path | Who |
|---|---|---|
| GET | `/auth/config` | anyone |
| POST | `/auth/login` | anyone (doctor or patient email + password) |
| POST | `/auth/register` | anyone (creates new doctor or patient account and updates CSV) |
| GET | `/auth/logout` | anyone |
| GET | `/api/me` | logged in |
| GET | `/api/patients?q=` | doctor (search by patient ID, name or phone; includes age, address and prior-visit count) |
| POST | `/api/patients` | doctor |
| GET | `/api/patients/{id}` | doctor, or that patient |
| POST | `/api/patients/{id}/encounters` | doctor |

Errors come back as `{"detail": "..."}` with 401, 403, 404 or 422.
