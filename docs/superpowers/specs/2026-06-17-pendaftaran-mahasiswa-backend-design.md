# Backend Pendaftaran Mahasiswa Design

## Summary

Build a FastAPI REST API for a student admission system. The API supports applicant registration and login, application form management, study program selection, required document uploads, and admin review with status updates.

The backend is intended to serve a separate frontend based on the Figma design "Pendaftaran Mahasiswa".

## Goals

- Provide JWT-based authentication for admins and applicants.
- Allow applicants to create and manage one active admission application.
- Allow applicants to upload required registration documents.
- Allow admins to list, inspect, filter, and update application statuses.
- Use MySQL as the primary database.
- Keep the code modular so the MVP can grow without restructuring the whole app.

## Non-Goals

- Payment processing.
- Ranking, scoring, or final selection automation.
- Server-rendered admin pages.
- Multi-campus or multi-period admissions.
- Email, WhatsApp, or notification delivery.

## Technology

- Framework: FastAPI
- Database: MySQL
- ORM: SQLAlchemy
- Migrations: Alembic
- Validation: Pydantic
- Authentication: JWT bearer tokens
- Password hashing: Passlib with bcrypt
- File upload storage: local `uploads/` directory
- Configuration: `.env` loaded through Pydantic settings

## Roles

### Applicant

Applicants can:

- Register an account.
- Login.
- View available study programs.
- Create and edit their own application while it is still a draft.
- Upload required documents.
- Submit the application.
- View their application status.

### Admin

Admins can:

- Login.
- View all submitted applications.
- Filter applications by status and study program.
- View application details and uploaded document metadata.
- Update an application status.

## Application Statuses

- `draft`: Applicant is still filling the form.
- `submitted`: Applicant has submitted the application.
- `review`: Admin is reviewing the application.
- `accepted`: Application has been accepted.
- `rejected`: Application has been rejected.

Applicants can edit applications only in `draft`. Admins can update submitted applications to `review`, `accepted`, or `rejected`.

## Data Model

### users

- `id`
- `email`
- `hashed_password`
- `full_name`
- `role`: `admin` or `applicant`
- `is_active`
- `created_at`
- `updated_at`

Constraints:

- `email` is unique.

### programs

- `id`
- `code`
- `name`
- `faculty`
- `degree`
- `quota`
- `is_active`
- `created_at`
- `updated_at`

Constraints:

- `code` is unique.

### applications

- `id`
- `user_id`
- `program_id`
- `registration_number`
- `status`
- `nik`
- `full_name`
- `birth_place`
- `birth_date`
- `gender`
- `address`
- `phone`
- `school_origin`
- `graduation_year`
- `created_at`
- `updated_at`
- `submitted_at`

Constraints:

- One applicant user can have only one active application.
- `nik` is unique across applications.
- `registration_number` is unique when present.

### documents

- `id`
- `application_id`
- `document_type`
- `original_filename`
- `stored_filename`
- `file_path`
- `mime_type`
- `file_size`
- `created_at`

Supported document types for the MVP:

- `identity_card`
- `diploma`
- `photo`

### application_status_logs

- `id`
- `application_id`
- `changed_by_user_id`
- `from_status`
- `to_status`
- `note`
- `created_at`

This table keeps an audit trail for admin decisions.

## API Design

### Authentication

- `POST /auth/register`
  - Creates an applicant account.
  - Public endpoint.

- `POST /auth/login`
  - Authenticates admin or applicant.
  - Returns a JWT access token.

- `GET /me`
  - Returns the authenticated user profile.

### Programs

- `GET /programs`
  - Lists active study programs.
  - Public endpoint.

### Applicant Applications

- `POST /applications`
  - Creates the applicant's draft application.
  - Applicant only.

- `GET /applications/me`
  - Returns the authenticated applicant's application.
  - Applicant only.

- `PUT /applications/me`
  - Updates the applicant's draft application.
  - Applicant only.

- `POST /applications/me/submit`
  - Submits the draft application.
  - Applicant only.

- `POST /applications/me/documents`
  - Uploads a document for the applicant's application.
  - Applicant only.

### Admin Applications

- `GET /admin/applications`
  - Lists applications with optional `status` and `program_id` filters.
  - Admin only.

- `GET /admin/applications/{id}`
  - Returns full application detail.
  - Admin only.

- `PATCH /admin/applications/{id}/status`
  - Updates application status and records a status log.
  - Admin only.

## Validation Rules

- Email must be unique.
- Passwords must be hashed before storage.
- Applicants cannot create more than one active application.
- NIK must be unique.
- Applicants can edit only `draft` applications.
- Applicants can submit only when required form fields are complete.
- Applicants can submit only when the required documents are uploaded.
- Accepted upload formats are PDF, JPG, and PNG.
- Upload size limit is configured through `.env`.
- Only admins can update application statuses.
- Status changes must be recorded in `application_status_logs`.

## File Upload Handling

Files are stored locally under `uploads/applications/{application_id}/`.

The database stores only metadata and the resolved file path. Stored filenames should be generated by the backend to avoid unsafe user-provided names and collisions.

The MVP does not expose public file URLs. Admin detail endpoints return document metadata. A later protected download endpoint can be added if the frontend needs direct file viewing.

## Error Handling

Use consistent JSON errors from FastAPI:

- `400` for invalid state transitions or incomplete submission.
- `401` for unauthenticated requests.
- `403` for role mismatch.
- `404` for missing records.
- `409` for unique constraint conflicts such as duplicate email or NIK.
- `422` for request validation errors.

## Project Structure

```text
app/
  main.py
  core/
    config.py
    security.py
  db/
    base.py
    session.py
  models/
    user.py
    program.py
    application.py
    document.py
    status_log.py
  schemas/
    auth.py
    user.py
    program.py
    application.py
    document.py
  api/
    deps.py
    routes/
      auth.py
      programs.py
      applications.py
      admin_applications.py
  services/
    applications.py
    uploads.py
alembic/
uploads/
tests/
```

## Seed Data

The initial implementation should include a safe way to create:

- One admin account for local development.
- A few study programs for frontend testing.

Admin credentials must be controlled through environment variables or a documented development seed command, not hard-coded into route logic.

## Testing Strategy

Use focused tests around the behavior most likely to break user flows:

- Register and login applicant.
- Login rejects wrong credentials.
- Applicant can create only one application.
- Applicant cannot edit after submit.
- Submit fails when required fields or documents are missing.
- Admin can list applications.
- Applicant cannot access admin endpoints.
- Admin status update creates a status log.

Database tests can use an isolated test database or a transaction-based fixture. If MySQL is not available in the test environment, the project should document the exact MySQL setup required for test execution.

## Open Decisions

- Exact frontend field names may change after direct Figma inspection or frontend integration.
- Protected document preview/download endpoints can be added once the frontend needs them.
- Admission period support is intentionally excluded from the first version.
