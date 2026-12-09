I want MediCore to feel like a real, interconnected hospital information system—not just a collection of pages with sample tables.

Below is the full project agenda, including the architecture, features, database, workflows, user roles, and the order in which the AI should build everything.
MEDICORE — Complete development blueprint










MediCore
Hospital Management & Longitudinal Electronic Health Record System
Full-stack project
Educational prototype · Fictional patient data only


Core vision: Every patient has one unified medical record. Every department contributes to it. Authorized healthcare professionals can access the patient's relevant medical history regardless of which department originally created it.

1. The complete application
MediCore should have these major modules:
01
Dashboard & Analytics

Hospital overview, patient statistics, admissions, department activity.



02
Patient Management

Registration, demographics, search, patient profiles, deceased status.



03
Departments

Emergency, Cardiology, Neurology, Pediatrics, Surgery, Radiology, Laboratory, Pharmacy and more.



04
Appointments & Scheduling

Bookings, check-ins, cancellations, queues and follow-ups.



05
Encounters & Clinical Records

Doctor visits, clinical notes, diagnoses, observations and treatment plans.



06
Longitudinal Medical History

One timeline containing records from every department and every previous encounter.



07
Medication Management

Prescriptions, medication history, dosages, frequency, duration, prescribers and status.



08
Laboratory Management

Lab orders, specimen tracking, results, reference ranges and historical results.



09
Radiology & Imaging

Imaging orders, reports, findings and links to relevant encounters.



10
Referrals

Internal and external referrals, receiving departments, reasons and status tracking.



11
Admissions & Bed Management

Hospital admission, wards, beds, transfers and discharge.



12
Pharmacy

Medication inventory, dispensing records and stock management.



13
Billing & Insurance

Invoices, service charges, payments and insurance records.



14
Staff & User Management

Doctors, nurses, administrators, pharmacists and department assignments.



15
Audit & Security

Access logs, record changes, user activity and role-based permissions.



2. The most important feature: one unified patient record
This is the heart of MediCore.

A patient should not have separate, disconnected medical histories for Cardiology, Emergency, Neurology and other departments.

Instead, every department contributes to one longitudinal record.








researchgate.net


For example, imagine a fictional patient named Daniel Anderson.
Patient timeline
Example data

1. January 12 — Emergency Department
   
   Patient visits with chest discomfort. Emergency physician documents symptoms and orders tests.
2. January 13 — Cardiology
   
   Patient is referred to Cardiology. Cardiologist reviews the emergency encounter and previous findings.
3. January 13 — Medication prescribed
   
   A fictional medication is prescribed. The record stores the prescribing doctor, dosage, frequency, duration and encounter.
4. February 02 — Follow-up
   
   Another physician opens the patient's record and can review the previous encounters and medication history.
5. March 10 — Neurology
   
   The Neurology department can review relevant previous medical history, with access recorded in the audit log.

Non-negotiable requirements:
- Every patient has one permanent unique patient ID.
- Every encounter belongs to a patient.
- Every clinical record identifies its author and department.
- Historical records remain available after a patient changes departments.
- Previous prescriptions remain visible even after they are discontinued or completed.
- Changes must create an audit trail.
- Records must never be silently overwritten.
- Authorized users can see the relevant history across departments.
- Patient status can be active, inactive, or deceased.
- A deceased patient's record remains available for authorized historical access.
3. User roles and permissions
MediCore needs a permission system rather than allowing every user to access everything.
Role	Main permissions
System Administrator	Manage users, roles, configuration
Hospital Administrator	Manage hospital operations and analytics
Doctor	Review history, document encounters, prescribe
Nurse	Record observations, assist with care documentation
Receptionist	Register patients, appointments, check-ins
Pharmacist	Review prescriptions, dispense medication
Lab Technician	Manage lab orders and results
Radiologist	Manage imaging reports
Billing Staff	Manage invoices and payments

Implement role-based access control (RBAC), department-level permissions, and an audit trail. Access to patient information should be logged, including who accessed which record and when.
4. Database architecture
The database must be designed before building all the pages. Otherwise, the application will become a collection of disconnected features.

Use PostgreSQL as the primary database.

The following is the proposed data model:
Table	Purpose
users	Login accounts
roles	User roles
user_roles	Role assignments
departments	Hospital departments
staff_profiles	Staff information
patients	Patient demographics
appointments	Appointment records
encounters	Patient visits
clinical_notes	Doctor and nurse documentation
diagnoses	Encounter diagnoses
observations	Vital signs and observations
medications	Medication catalog
prescriptions	Prescribing records
prescription_items	Individual prescribed medications
medication_history	Medication status and historical changes
lab_orders	Laboratory requests
lab_results	Laboratory results
imaging_orders	Radiology requests
imaging_reports	Imaging reports
referrals	Department referrals
admissions	Hospital admissions
bed_assignments	Ward and bed history
discharges	Discharge records
pharmacy_inventory	Medication stock
dispensing_records	Medication dispensing
invoices	Billing
payments	Payment records
audit_logs	Access and change history
patient_status_history	Patient status changes

Database design rules:
1. Use foreign keys to connect related records.
2. Use UUIDs or another consistent unique identifier strategy.
3. Use timestamps for important events.
4. Preserve historical records.
5. Use transactions for important multi-step operations.
6. Use soft deletion only where appropriate; do not erase clinical history.
7. Track the author, department and source encounter for clinical documentation.
8. Store timestamps consistently and display them in the user's configured timezone.
5. How the modules connect
This is the workflow that makes MediCore a real integrated system.
Patient Registration

Create a permanent patient profile

Appointment / Emergency Visit

Create an encounter

Clinical Documentation

Notes · Diagnoses · Observations · Orders

Laboratory


Radiology


Pharmacy


Specialist Referral



Unified Patient Record

All departments contribute to one longitudinal history

Follow-up / Admission / Discharge

Continue the patient's documented journey


For example, when a doctor creates a Cardiology encounter, that encounter must immediately appear in the patient's unified history. When another authorized doctor opens the same patient, they should see that Cardiology encounter without manually transferring records.
6. Frontend design and pages
I recommend a professional hospital dashboard rather than a generic admin template.






















13














The main navigation should be:
- Dashboard
- Patients
- Appointments
- Encounters
- Departments
- Admissions
- Laboratory
- Radiology
- Pharmacy
- Referrals
- Billing
- Staff
- Reports & Analytics
- Audit Logs
- Settings
Patient profile layout

Each patient profile should have:
- Overview
- Medical History
- Encounters
- Diagnoses
- Medications
- Allergies
- Laboratory Results
- Imaging
- Referrals
- Admissions
- Documents
- Timeline
Use search, filters, pagination, confirmation dialogs, loading states, error states and clear status indicators.
7. Technology stack
Since the existing starter uses React and FastAPI, I recommend continuing with that rather than restarting with an entirely different stack.
Layer	Technology
Frontend	React + TypeScript
Build tool	Vite
Styling	Tailwind CSS or a consistent component system
Backend	Python + FastAPI
ORM	SQLAlchemy
Database	PostgreSQL
Migrations	Alembic
Authentication	Secure session or token-based authentication
Validation	Pydantic
API documentation	OpenAPI / Swagger
Testing	Pytest + frontend testing
Deployment	Docker

Keep the backend modular. Avoid putting the entire application into one giant Python file.

Suggested structure:
MediCore/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── types/
│   │   └── App.tsx
│   │
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── permissions/
│   │   ├── database/
│   │   └── main.py
│   │
│   └── tests/
│
├── docs/
├── docker-compose.yml
└── README.md



8. The actual development pipeline
Do not ask VS Code to build all 15 modules in one shot. It may generate a beautiful frontend with buttons that do nothing, disconnected database tables and incomplete workflows.

Build in phases. Each phase must be tested before proceeding.
Development roadmap
1. Phase 1 — Project foundation
   
   Set up frontend, backend, PostgreSQL, environment variables, migrations, API structure and Docker.
   Build first
2. Phase 2 — Authentication & authorization
   
   Login, logout, password security, user management, RBAC and department permissions.
3. Phase 3 — Patient management
   
   Registration, patient directory, search, patient profiles, unique IDs and patient status.
4. Phase 4 — Unified patient record
   
   Longitudinal timeline, encounters, clinical notes, diagnoses, observations and historical documentation.
   Core milestone
5. Phase 5 — Medication management
   
   Medication catalog, prescriptions, dosage, frequency, duration, prescriber, status and medication history.
6. Phase 6 — Departments & referrals
   
   Department workflows, internal referrals, specialist review and referral tracking.
7. Phase 7 — Laboratory & radiology
   
   Orders, results, reports, historical records and encounter connections.
8. Phase 8 — Admissions & discharge
   
   Admission workflow, wards, beds, patient transfers and discharge summaries.
9. Phase 9 — Pharmacy & billing
   
   Inventory, dispensing, invoices, payments and service charges.
10. Phase 10 — Analytics & reporting
    
    Hospital statistics, patient trends, department activity, admissions and operational reports.
11. Phase 11 — Audit, security & testing
    
    Audit history, permission checks, validation, error handling, integration tests and security review.
12. Phase 12 — Final polish
    
    Responsive interface, realistic fictional seed data, documentation, demo accounts and final presentation.

9. Your master instruction for VS Code AI
This is the most important part. Give the following instructions to your coding agent. It establishes the project's rules before it starts making changes.
MASTER PROJECT INSTRUCTION — MEDICORE
You are the lead software architect and senior full-stack developer responsible for building MediCore, a comprehensive Hospital Management and Longitudinal Electronic Health Record System.
PROJECT OBJECTIVE
Build a complete, functional, full-stack hospital information system named MediCore.

This must be a working application, not a static UI prototype. All major features must connect to the backend and database. Forms must validate data, buttons must perform real actions, records must persist, and related modules must communicate with one another.

The most important architectural principle is that every patient has one unified longitudinal medical record accessible to authorized healthcare professionals across departments.
TECHNOLOGY
- Frontend: React, TypeScript and Vite.
- Backend: Python and FastAPI.
- Database: PostgreSQL.
- ORM: SQLAlchemy.
- Database migrations: Alembic.
- Validation: Pydantic.
- Testing: Pytest and appropriate frontend testing tools.
- Containerization: Docker and Docker Compose.
Use a modular, maintainable architecture. Do not put the entire application into a single file.
CORE FUNCTIONAL REQUIREMENTS
1. Patient registration, directory, search and unique identifiers.
2. User authentication, roles and permissions.
3. Department and staff management.
4. Appointment scheduling and check-in.
5. Patient encounters and clinical documentation.
6. Unified longitudinal patient history.
7. Diagnosis and observation records.
8. Medication catalog, prescriptions and medication history.
9. Laboratory orders and results.
10. Radiology orders and reports.
11. Internal and external referrals.
12. Admissions, transfers, bed assignments and discharge.
13. Pharmacy inventory and dispensing.
14. Billing and payments.
15. Hospital analytics and reporting.
16. Audit logs and historical record preservation.
17. Patient status management, including deceased status.
CRITICAL PATIENT RECORD REQUIREMENTS
Every patient must have a single persistent patient identity.

Every encounter, prescription, diagnosis, lab result, imaging report, referral, admission and discharge must be associated with the correct patient.

Authorized healthcare professionals must be able to access relevant historical records across departments.

For every clinical record, preserve:
- Original author.
- Department.
- Date and time.
- Related encounter.
- Record status.
- Creation and modification history.
Never silently overwrite historical clinical records. Use amendments or versioned changes with audit history.

Prescriptions must retain historical information, including medication, dosage, route, frequency, duration, prescribing professional, date prescribed and current or historical status.

Discontinued or completed medications must remain visible in medication history.

Patient records must remain available for authorized historical review even when the patient is inactive or deceased.
SECURITY REQUIREMENTS
Implement role-based access control and least-privilege permissions.

Log patient record access and important modifications.

Protect credentials and sensitive configuration using environment variables and secure password hashing.

Validate and authorize all backend operations. Never rely only on frontend permission checks.

Use fictional patient information only. This is an educational prototype and must not be represented as a clinically validated or HIPAA-compliant production EHR.
USER INTERFACE
Create a professional, modern hospital software interface.

Include:
- Consistent sidebar navigation.
- Dashboard and analytics.
- Patient directory.
- Detailed patient profiles.
- Search and filtering.
- Data tables with pagination.
- Forms and confirmation dialogs.
- Loading, empty and error states.
- Responsive layouts.
- Clear status indicators.
- Accessible controls.
Every visible feature must have meaningful behavior. Do not create decorative buttons that do nothing.
DEVELOPMENT RULES
Build in phases, not all at once.

Before implementing a new module:
1. Inspect the existing project.
2. Understand the current database relationships.
3. Plan the required backend models, API endpoints and frontend pages.
4. Implement the backend and database changes.
5. Implement the frontend integration.
6. Add validation and error handling.
7. Write tests.
8. Run tests and fix failures.
9. Update documentation.
Do not remove existing working features to implement new ones.

Do not duplicate patient records when a new encounter is created.

Use database transactions for operations involving multiple related records.

Do not fabricate successful API responses or use frontend-only mock data as a substitute for backend functionality.

Use realistic fictional seed data for demonstrations.
FIRST TASK
Inspect the existing repository and identify which parts of MediCore have already been implemented.

Create or update:
- Project architecture documentation.
- Database relationship documentation.
- Development roadmap.
- API conventions.
- Environment setup instructions.
Then implement Phase 1 only.

Do not begin every module simultaneously. Complete each phase, test it, and summarize what was implemented, what works, what remains and how to run it.

Your priority is a reliable, interconnected system with a strong database architecture—not simply a visually impressive dashboard.




10. How to work with VS Code
Here's how I recommend you use the AI agent.
1. Open the existing MediCore project folder in VS Code.
2. Open the AI coding agent in Agent mode, with permission to inspect and edit the project.
3. Paste the master instruction above.
4. Let it inspect your existing files and complete Phase 1.
5. Review its changes and run the application.
6. Give it the next phase instruction only after the previous phase passes its tests.
For each phase, use this instruction:
Implement Phase [NUMBER]: [PHASE NAME] from the MediCore development roadmap.

First inspect the existing project and its current implementation. Preserve working functionality and follow the master project requirements.

Implement the complete feature across the database, backend API, frontend interface, validation, authorization and tests as applicable.

All features must use real backend functionality and persistent database records. Ensure the new module integrates with the unified patient record and other relevant modules.

Run the relevant tests, fix any failures, and verify the feature works end to end.

At the end, provide:
1. Files created or modified.
2. Database changes and migrations.
3. API endpoints implemented.
4. Frontend functionality implemented.
5. Tests performed and their results.
6. Any remaining limitations.
7. Exact instructions to run and verify the feature.
Do not move on to another phase until this phase is complete and tested.




11. Final acceptance checklist
This is how you will know whether the project is actually finished.
MediCore completion checklist
0/14



[ ] A user can log in and sees features allowed by their role.
[ ] A receptionist can register a patient and find them later.
[ ] A doctor can create an encounter for an existing patient.
[ ] A doctor in another department can view authorized historical encounters.
[ ] The original author and department are preserved in clinical records.
[ ] Medication history displays previous as well as current prescriptions.
[ ] A referral connects the originating encounter to the receiving department.
[ ] Lab and imaging results appear in the patient's unified history.
[ ] Admissions, transfers and discharges retain their history.
[ ] Deceased patients remain available for authorized historical review.
[ ] Important access and modification events appear in audit logs.
[ ] All important data persists after restarting the application.
[ ] Backend permission checks prevent unauthorized operations.
[ ] The test suite passes and the README explains how to run the system.


My recommendation
Don't prioritize the number of modules. Prioritize the quality of the connections between them.

A hospital dashboard with 15 disconnected modules is a weaker project than a system where a patient's entire medical journey is connected, searchable, traceable and historically preserved.

The first major milestone should be this:

Register a patient → create an Emergency encounter → document a diagnosis → create a prescription → refer the patient to Cardiology → log in as a Cardiologist → open the same patient → see the entire previous history.

If MediCore can do that correctly, you have established the foundation for the rest of the system.

One important boundary: use fictional data throughout this project. It is an educational demonstration, not a production clinical system.

## Prototype status

The repository now includes a runnable MediCore prototype covering the Phase 1 foundation and the primary unified-record workflow:

- Patient registration and search
- Emergency, cardiology, and other encounters
- Diagnoses, prescriptions, referrals, and a unified patient timeline
- Persistent SQLite storage for local development
- PostgreSQL-ready Docker configuration
- Audit-log entries for patient access and encounter creation

### Local setup

1. Start the backend:

```powershell
cd "backend (Ary)"
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

2. Start the frontend:

```powershell
cd "Frontend (Sandesh)"
npm install
npm run dev
```

Open `http://localhost:5173`. API documentation is available at `http://localhost:8000/docs`.

### Docker

From `docker-compose.yml`:

```powershell
docker compose up --build
```