# MediCore

A hospital record system where doctors from different departments share one medical history for each patient.

- A doctor logs in with Google, searches for a patient by patient ID or name, and sees every earlier visit no matter which department recorded it.
- A doctor can register a new patient and add a visit with symptoms, diagnosis, medication and a referral to another department.
- A patient logs in with Google and sees only their own visit history.

All patient data in this project is made up. It comes from `backend/data`, which is made by `backend/scripts/make_sample_data.py`: 10 doctors, 50 patients and their visits.

## Stack

- Backend: FastAPI and SQLAlchemy, with SQLite locally or PostgreSQL through `DATABASE_URL`
- Login: Google through Authlib
- Frontend: React and TypeScript with Vite

## Google login setup

1. In the Google Cloud console, create an OAuth client of type "Web application".
2. Add these authorized redirect URIs:
   - `http://localhost:5173/auth/callback` for local development
   - `https://<your-render-app>.onrender.com/auth/callback` once deployed
3. Copy `backend/.env.example` to `backend/.env` and fill it in:
   - `SECRET_KEY`: any long random string
   - `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: from the OAuth client
   - `DEMO_DOCTOR_EMAIL`: a Google account that can log in as a doctor
   - `DEMO_PATIENT_EMAIL`: a Google account that can log in as a patient

Only emails that are already in the doctors or patients table can log in. The two demo emails are added when the app starts.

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

For local testing without Google OAuth, set `DEV_AUTH_ENABLED=1` and `DEV_AUTH_PASSWORD=local-demo-only` in `backend/.env`, then restart the backend. The home page will let you choose a sample doctor by email and sign in with that local demo password. This password is not your email password. Keep demo auth disabled outside local development; Google login remains available when the flag is off.

To start over with fresh sample data, delete `backend/medicore.db` and start the backend again.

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
