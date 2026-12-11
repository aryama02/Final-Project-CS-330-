# Norse Care

A hospital record system where doctors from different departments share one medical history for each patient.

- A doctor signs in or opens a new doctor account, searches for a patient by patient ID or name, and sees every earlier visit no matter which department recorded it.
- A doctor can register a new patient and add a visit with symptoms, diagnosis, medication and a referral to another department.
- A patient signs in or opens a new patient account and sees only their own visit history.

All patient data in this project is made up. It comes from `backend/data`, which is made by `backend/scripts/make_sample_data.py`: 10 doctors, 50 patients and their visits. Registered doctor and patient credentials (`name`, `email`, `password`) are stored separately in `backend/data/doctor_accounts.csv` and `backend/data/patient_accounts.csv`.

## Stack

- Backend: FastAPI and SQLAlchemy, with SQLite locally or PostgreSQL through `DATABASE_URL`
- Login: Direct email & password login and role-based signup (Google OAuth disabled for now)
- Frontend: React, TypeScript, Vite, and Three.js (3D landing page)

## Running it locally

Backend, from the `backend` folder:

```
python -m venv .venv
source .venv/bin/activate        # on Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend, from the `frontend` folder:

```
npm install
npm run dev
```

Then open http://localhost:5173. The frontend sends `/api` and `/auth` requests to the backend.

Sample credentials (`norsecare123` for seeded accounts):
- Doctor: `swilliamson@norsecare.example`
- Patient: `nicole.harmon@example.com`

To start over with fresh sample data, delete `backend/norsecare.db` and start the backend again.

## Tests

```
cd backend && pytest
cd frontend && npm test
```

## Deploying

The `Dockerfile` builds the frontend and serves it from the backend, so the whole app is one web service. On Render, create a web service from this repo with the Docker runtime and set the same variables as in `.env`, plus `HTTPS_ONLY=1`. Set `DATABASE_URL` to a PostgreSQL database so the data stays after a restart.

## Team

- Mahadi Aryan: database and backend
- Sandesh Bhandari: frontend, login and hosting
