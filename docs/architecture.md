# MediCore prototype architecture

MediCore uses a modular FastAPI backend and a React/TypeScript Vite frontend.

## Persistence

- `patients` is the permanent patient identity.
- `encounters` belong to one patient.
- `diagnoses`, `prescriptions`, and `referrals` preserve the source encounter.
- `audit_logs` records access and modification events.
- SQLite is the local-development default. Set `DATABASE_URL` to a PostgreSQL URL for container or shared deployment.

## API conventions

- JSON request and response bodies
- Resource routes under `/api`
- Pydantic validation for create operations
- HTTP `201` for created resources and `404` for missing resources
- FastAPI OpenAPI documentation at `/docs`
