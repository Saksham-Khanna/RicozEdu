# 02 — Complete Product Requirements Document (PRD): RicozEdu

## 1. Executive Summary
RicozEdu is a comprehensive MERN stack enterprise platform designed to manage educational institutions at scale. This PRD outlines the functional and non-functional requirements, module specifications, user stories, acceptance criteria, and technical architecture of the platform.

## 2. Product Vision
To empower educational institutions worldwide with a secure, multi-tenant management system that optimizes institutional workflows and enhances student success.

## 3. Product Goals
- Provide 100% data isolation between educational institutions.
- Support seamless onboarding of institutions with trial and subscription plans.
- Enable real-time attendance tracking and grading workflows.
- Deliver a responsive, high-performance UI built with React, Vite, and Tailwind CSS.

## 4. Business Objectives
- Establish RicozEdu as a premier SaaS education management solution.
- Support SaaS subscription tiers (Trial, Standard, Premium).
- Ensure high availability and audit-ready activity logging.

## 5. Target Audience
- Educational institution administrators, deans, principals, professors, teachers, students, and parents.

## 6. User Personas
- **Helena Marsh (Institution Admin)**: Manages Northbridge University, registers students and teachers, configures courses.
- **Daniel Okafor (Teacher)**: Teaches Computer Science, marks attendance, grades assignments.
- **Amara Collins (Student)**: Enrolled in CS101, submits assignments, tracks GPA and attendance.
- **Robert Collins (Parent)**: Father of Amara and Leo Collins, monitors their academic progress.

## 7. User Roles and Permissions
| Role | Scope | Key Permissions |
| :--- | :--- | :--- |
| `super_admin` | Global / Platform | Manage institutions, view platform reports, platform activity logs. |
| `institution_admin` | Tenant (`institutionId`) | Manage students, teachers, departments, courses, exams, institution settings. |
| `institution_teacher` | Tenant (`institutionId`) | Manage assigned courses, mark attendance, grade exams/assignments, upload materials. |
| `institution_student` | Tenant (`institutionId`) | View enrolled courses, submit assignments, view personal grades & attendance. |
| `institution_parent` | Tenant (`institutionId`) | View linked children's reports, attendance, and exam results. |

## 8. Functional Requirements
- **FR-001 (Auth)**: Users must be able to securely log in using email and password, issuing an HTTP-only JWT cookie. (`server/src/controllers/auth.controller.js`)
- **FR-002 (Tenant Isolation)**: All institutional API queries must filter by `institutionId` bound to the authenticated user's session. (`server/src/utils/http.js`)
- **FR-003 (Student Import)**: Institution admins must be able to import students in bulk via CSV. (`server/src/controllers/students.controller.js`)
- **FR-004 (Attendance)**: Teachers and admins must be able to record daily attendance (present, absent, late) per course. (`server/src/controllers/attendance.controller.js`)
- **FR-005 (Examinations & Grading)**: Admins/teachers must be able to schedule exams, input marks, calculate grades automatically, and publish results. (`server/src/controllers/exams.controller.js`)

## 9. Non-Functional Requirements
- **NFR-001 (Security)**: Passwords must be hashed using `bcryptjs` with salt rounds = 10.
- **NFR-002 (Performance)**: Frontend SPA client bundle must build successfully with Vite under 15 seconds.
- **NFR-003 (Scalability)**: MongoDB models must utilize indexes on frequently queried fields (`institutionId`, `studentId`, `courseId`, `email`).

## 10. Module-wise Specifications
### A. Authentication Module (`client/src/pages/LoginPage.jsx`, `server/src/controllers/auth.controller.js`)
- Supports email/password sign-in, registration of new institutions, forgot password, and reset password.
### B. Student Management Module (`client/src/pages/StudentsPage.jsx`, `server/src/controllers/students.controller.js`)
- CRUD operations, search, filtering by department/status, CSV export, and bulk import.
### C. Teacher Management Module (`client/src/pages/TeachersPage.jsx`, `server/src/controllers/teachers.controller.js`)
- Faculty management, employment status, qualifications, and department association.
### D. Course & Syllabus Module (`client/src/pages/CoursesPage.jsx`, `server/src/controllers/courses.controller.js`)
- Course scheduling, credit assignment, capacity limits, syllabus modules, and enrolments.
### E. Attendance Module (`client/src/pages/AttendancePage.jsx`, `server/src/controllers/attendance.controller.js`)
- Daily attendance logging and historical records.
### F. Examinations & Assignments Module (`client/src/pages/ExamsPage.jsx`, `client/src/pages/AssignmentsPage.jsx`)
- Exam scheduling, mark entry, grade calculation, assignment creation, student submissions, and teacher feedback.

## 11. User Stories & Acceptance Criteria
- **US-001**: As an Institution Admin, I want to register a new student so they can access their student portal.
  - *Acceptance Criteria*: Providing valid name, email, password, and student code creates both the User and Student records, returning login credentials.

## 12. Business Rules
- BR-001: Unique student and employee codes must be enforced per institution.
- BR-002: Suspended institutions or suspended user accounts must be blocked from logging in.

## 13. User Workflows
- Detailed in `product-docs/05-user-workflows.md`.

## 14. Integrations & Security
- RESTful JSON API over HTTP with secure cookie sessions. Mongoose ODM schema validation.

## 15. Future Scope
- See `product-docs/06-product-roadmap.md`.
