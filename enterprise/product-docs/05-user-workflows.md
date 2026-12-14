# 05 — End-to-End User Workflows: RicozEdu

## 1. Authentication Workflow
1. User navigates to `/login`.
2. Enters email and password (or clicks one of the Demo Workspace quick-signin buttons).
3. Backend (`/api/auth/login`) validates credentials, checks user and tenant status, updates `lastLoginAt`, and sets the HTTP-only JWT cookie (`ricoz_token`).
4. User is redirected to `/dashboard`.

## 2. Institution Registration Workflow
1. Prospective workspace admin visits `/register`.
2. Fills in institution name, code, type, administrator name, work email, and password.
3. Backend (`/api/auth/register`) validates uniqueness of institution code and email, creates the Institution record, creates the Admin User record, and issues the session cookie.
4. User is redirected to `/dashboard`.

## 3. Student Registration & CSV Import Workflow
1. **Manual Registration**: Institution Admin visits `/students`, clicks "Add student", and fills out the student registration form (`POST /api/students`). Backend creates User and Student records, returning login credentials.
2. **Bulk CSV Import**: Admin clicks "Bulk import", uploads a CSV file containing student names and emails (`POST /api/students/import`), and receives an import summary.

## 4. Attendance Marking Workflow
1. Teacher or Admin visits `/attendance`.
2. Selects a course and date.
3. Marks students as present, absent, or late (`POST /api/attendance`).
4. Attendance statistics update instantly on student and admin dashboards.

## 5. Examination & Grading Workflow
1. Admin or Teacher schedules an examination at `/exams` (`POST /api/exams`).
2. After the exam, admin/teacher inputs student marks at `/exams/[id]` (`POST /api/exams/[id]/results`). System automatically computes letter grades based on percentage.
3. Admin/teacher clicks "Publish results" (`POST /api/exams/[id]/publish`), making results visible to students and parents.
