# Pendaftaran Mahasiswa Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a FastAPI + MySQL REST API for applicant registration, admission applications, document uploads, and admin review.

**Architecture:** The app is split into focused FastAPI routers, SQLAlchemy models, Pydantic schemas, and small service modules for application rules and uploads. MySQL is the default runtime database through `DATABASE_URL`, while tests override the dependency with an isolated SQLite database so behavior can be verified without a local MySQL server.

**Tech Stack:** FastAPI, SQLAlchemy 2.x, Alembic, PyMySQL, Pydantic Settings, Passlib bcrypt, python-jose JWT, pytest, httpx.

---

## File Structure

- `requirements.txt`: Python dependencies for app and tests.
- `.env.example`: documented runtime configuration.
- `.gitignore`: excludes local virtualenv, uploads, `.env`, caches, and workflow scratch files.
- `app/main.py`: FastAPI app factory and router registration.
- `app/core/config.py`: environment-driven settings.
- `app/core/security.py`: password hashing and JWT helpers.
- `app/db/base.py`: imports model metadata for migrations.
- `app/db/session.py`: SQLAlchemy engine/session dependency.
- `app/models/*.py`: SQLAlchemy tables and enums.
- `app/schemas/*.py`: request/response models.
- `app/api/deps.py`: authenticated user and role dependencies.
- `app/api/routes/*.py`: public, applicant, and admin endpoints.
- `app/services/applications.py`: application state and submit validation rules.
- `app/services/uploads.py`: document file validation and storage.
- `app/seed.py`: local development seed command.
- `alembic.ini`, `alembic/env.py`, `alembic/versions/0001_initial.py`: migration setup.
- `tests/conftest.py`: isolated test app/database fixtures.
- `tests/test_auth.py`: auth behavior.
- `tests/test_applications.py`: applicant application behavior.
- `tests/test_admin.py`: admin behavior.

## Tasks

### Task 1: Project Skeleton and Baseline Tests

**Files:**
- Create: `requirements.txt`
- Create: `.env.example`
- Create: `.gitignore`
- Create: `app/main.py`
- Create: `app/core/config.py`
- Create: `app/db/session.py`
- Create: `tests/conftest.py`
- Create: `tests/test_health.py`

- [ ] **Step 1: Write the failing health test**

```python
def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

- [ ] **Step 2: Run the test and verify RED**

Run: `python -m pytest tests/test_health.py -v`

Expected: FAIL because `app.main` or `/health` does not exist yet.

- [ ] **Step 3: Add dependencies and minimal app**

Create the FastAPI app with a `/health` route and settings/database scaffolding. The route must return `{"status": "ok"}`.

- [ ] **Step 4: Run the test and verify GREEN**

Run: `python -m pytest tests/test_health.py -v`

Expected: PASS.

### Task 2: Models, Schemas, and Database Migration

**Files:**
- Create: `app/models/user.py`
- Create: `app/models/program.py`
- Create: `app/models/application.py`
- Create: `app/models/document.py`
- Create: `app/models/status_log.py`
- Create: `app/db/base.py`
- Create: `app/schemas/user.py`
- Create: `app/schemas/program.py`
- Create: `app/schemas/application.py`
- Create: `app/schemas/document.py`
- Create: `alembic.ini`
- Create: `alembic/env.py`
- Create: `alembic/versions/0001_initial.py`
- Modify: `tests/conftest.py`

- [ ] **Step 1: Write failing model tests through API fixtures**

Use fixtures to create users, programs, applications, documents, and status logs. Verify unique constraints and relationships through endpoint-level tests in later tasks instead of testing SQLAlchemy internals directly.

- [ ] **Step 2: Run tests and verify RED**

Run: `python -m pytest tests -v`

Expected: FAIL because models and metadata do not exist yet.

- [ ] **Step 3: Add SQLAlchemy models and migration**

Implement tables from the design spec: `users`, `programs`, `applications`, `documents`, and `application_status_logs`.

- [ ] **Step 4: Run tests and verify GREEN for existing coverage**

Run: `python -m pytest tests/test_health.py -v`

Expected: PASS.

### Task 3: Authentication

**Files:**
- Create: `app/core/security.py`
- Create: `app/schemas/auth.py`
- Create: `app/api/deps.py`
- Create: `app/api/routes/auth.py`
- Modify: `app/main.py`
- Create: `tests/test_auth.py`

- [ ] **Step 1: Write failing auth tests**

```python
def test_register_and_login_applicant(client):
    register = client.post("/auth/register", json={
        "email": "sari@example.com",
        "password": "secret123",
        "full_name": "Sari Putri"
    })
    assert register.status_code == 201
    assert register.json()["role"] == "applicant"

    login = client.post("/auth/login", json={
        "email": "sari@example.com",
        "password": "secret123"
    })
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"
    assert login.json()["access_token"]


def test_login_rejects_wrong_password(client):
    client.post("/auth/register", json={
        "email": "sari@example.com",
        "password": "secret123",
        "full_name": "Sari Putri"
    })
    response = client.post("/auth/login", json={
        "email": "sari@example.com",
        "password": "wrongpass"
    })
    assert response.status_code == 401
```

- [ ] **Step 2: Run tests and verify RED**

Run: `python -m pytest tests/test_auth.py -v`

Expected: FAIL because auth routes do not exist.

- [ ] **Step 3: Implement auth**

Hash passwords with bcrypt, create applicant users through `/auth/register`, issue JWT tokens through `/auth/login`, and expose `/me`.

- [ ] **Step 4: Run tests and verify GREEN**

Run: `python -m pytest tests/test_auth.py -v`

Expected: PASS.

### Task 4: Programs and Applicant Applications

**Files:**
- Create: `app/api/routes/programs.py`
- Create: `app/api/routes/applications.py`
- Create: `app/services/applications.py`
- Modify: `app/main.py`
- Create: `tests/test_applications.py`

- [ ] **Step 1: Write failing applicant tests**

```python
def test_applicant_can_create_one_draft_application(client, auth_headers, program):
    response = client.post("/applications", headers=auth_headers, json={
        "program_id": program.id,
        "nik": "3372010101010001",
        "full_name": "Sari Putri",
        "birth_place": "Semarang",
        "birth_date": "2006-01-01",
        "gender": "female",
        "address": "Jl. Mawar 1",
        "phone": "081234567890",
        "school_origin": "SMA 1",
        "graduation_year": 2024
    })
    assert response.status_code == 201
    assert response.json()["status"] == "draft"

    duplicate = client.post("/applications", headers=auth_headers, json=response.json())
    assert duplicate.status_code == 409


def test_applicant_cannot_edit_after_submit(client, auth_headers, program, required_documents):
    client.post("/applications", headers=auth_headers, json={
        "program_id": program.id,
        "nik": "3372010101010001",
        "full_name": "Sari Putri",
        "birth_place": "Semarang",
        "birth_date": "2006-01-01",
        "gender": "female",
        "address": "Jl. Mawar 1",
        "phone": "081234567890",
        "school_origin": "SMA 1",
        "graduation_year": 2024
    })
    submit = client.post("/applications/me/submit", headers=auth_headers)
    assert submit.status_code == 200

    update = client.put("/applications/me", headers=auth_headers, json={
        "address": "Jl. Baru 2"
    })
    assert update.status_code == 400
```

- [ ] **Step 2: Run tests and verify RED**

Run: `python -m pytest tests/test_applications.py -v`

Expected: FAIL because program and application routes do not exist.

- [ ] **Step 3: Implement programs and draft application flow**

Add public `GET /programs`, applicant `POST /applications`, `GET /applications/me`, and `PUT /applications/me`. Enforce one active application and draft-only editing.

- [ ] **Step 4: Run tests and verify GREEN for implemented flow**

Run: `python -m pytest tests/test_applications.py -v`

Expected: PASS for create/read/update validation tests.

### Task 5: Document Uploads and Submit Validation

**Files:**
- Create: `app/services/uploads.py`
- Modify: `app/api/routes/applications.py`
- Modify: `app/services/applications.py`
- Modify: `tests/test_applications.py`

- [ ] **Step 1: Write failing upload and submit tests**

```python
def test_submit_fails_until_required_documents_uploaded(client, auth_headers, program):
    client.post("/applications", headers=auth_headers, json={
        "program_id": program.id,
        "nik": "3372010101010001",
        "full_name": "Sari Putri",
        "birth_place": "Semarang",
        "birth_date": "2006-01-01",
        "gender": "female",
        "address": "Jl. Mawar 1",
        "phone": "081234567890",
        "school_origin": "SMA 1",
        "graduation_year": 2024
    })
    missing = client.post("/applications/me/submit", headers=auth_headers)
    assert missing.status_code == 400

    for document_type in ["identity_card", "diploma", "photo"]:
        upload = client.post(
            "/applications/me/documents",
            headers=auth_headers,
            data={"document_type": document_type},
            files={"file": ("doc.pdf", b"%PDF-1.4 test", "application/pdf")},
        )
        assert upload.status_code == 201

    submitted = client.post("/applications/me/submit", headers=auth_headers)
    assert submitted.status_code == 200
    assert submitted.json()["status"] == "submitted"
```

- [ ] **Step 2: Run test and verify RED**

Run: `python -m pytest tests/test_applications.py::test_submit_fails_until_required_documents_uploaded -v`

Expected: FAIL because upload and submit rules do not exist.

- [ ] **Step 3: Implement uploads and submit validation**

Store files under `uploads/applications/{application_id}/`, save metadata, require `identity_card`, `diploma`, and `photo` before submission, and generate a registration number on submit.

- [ ] **Step 4: Run tests and verify GREEN**

Run: `python -m pytest tests/test_applications.py -v`

Expected: PASS.

### Task 6: Admin Review and Seed Command

**Files:**
- Create: `app/api/routes/admin_applications.py`
- Create: `app/seed.py`
- Modify: `app/main.py`
- Create: `tests/test_admin.py`
- Create: `README.md`

- [ ] **Step 1: Write failing admin tests**

```python
def test_applicant_cannot_access_admin_applications(client, auth_headers):
    response = client.get("/admin/applications", headers=auth_headers)
    assert response.status_code == 403


def test_admin_can_update_status_and_status_log_is_created(client, admin_headers, submitted_application):
    response = client.patch(
        f"/admin/applications/{submitted_application.id}/status",
        headers=admin_headers,
        json={"status": "review", "note": "Dokumen sedang dicek"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "review"
```

- [ ] **Step 2: Run tests and verify RED**

Run: `python -m pytest tests/test_admin.py -v`

Expected: FAIL because admin routes do not exist.

- [ ] **Step 3: Implement admin routes and seed command**

Add admin-only list/detail/status update routes, create a status log on status update, and add `python -m app.seed` for local admin/program seeding.

- [ ] **Step 4: Run tests and verify GREEN**

Run: `python -m pytest tests/test_admin.py -v`

Expected: PASS.

### Task 7: Final Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Run full test suite**

Run: `python -m pytest -v`

Expected: all tests pass.

- [ ] **Step 2: Verify app import**

Run: `python -c "from app.main import app; print(app.title)"`

Expected: prints `Pendaftaran Mahasiswa API`.

- [ ] **Step 3: Check git status**

Run: `git status --short`

Expected: changed project files are visible, with local runtime artifacts ignored.

## Self-Review

- Spec coverage: auth, users, programs, applications, uploads, admin review, status logs, MySQL config, Alembic migration, local seed data, and tests are covered.
- Placeholder scan: no placeholder work remains in this plan; all tasks name files, behavior, commands, and expected results.
- Type consistency: endpoints, statuses, roles, and document types match the design spec.
