# 03 — Feature Inventory & Implementation Status: RicozEdu

| Module | Feature Name | Classification | Source Files |
| :--- | :--- | :--- | :--- |
| **Auth** | User Login (JWT cookie) | Fully Implemented | `server/src/controllers/auth.controller.js`, `client/src/pages/LoginPage.jsx` |
| **Auth** | Institution Registration | Fully Implemented | `server/src/controllers/auth.controller.js`, `client/src/pages/RegisterPage.jsx` |
| **Auth** | Forgot & Reset Password | Fully Implemented | `server/src/controllers/auth.controller.js`, `client/src/pages/ForgotPasswordPage.jsx` |
| **Dashboard** | Role-based Dashboard Widgets | Fully Implemented | `server/src/controllers/dashboard.controller.js`, `client/src/pages/DashboardPage.jsx` |
| **Institutions** | Multi-tenant Institution CRUD | Fully Implemented | `server/src/controllers/institutions.controller.js`, `client/src/pages/InstitutionsPage.jsx` |
| **Students** | Student Management & Filters | Fully Implemented | `server/src/controllers/students.controller.js`, `client/src/pages/StudentsPage.jsx` |
| **Students** | Bulk CSV Import | Fully Implemented | `server/src/controllers/students.controller.js`, `client/src/pages/StudentsPage.jsx` |
| **Teachers** | Faculty Directory & CRUD | Fully Implemented | `server/src/controllers/teachers.controller.js`, `client/src/pages/TeachersPage.jsx` |
| **Departments** | Department & Program Management | Fully Implemented | `server/src/controllers/departments.controller.js`, `client/src/pages/DepartmentsPage.jsx` |
| **Courses** | Course Scheduling & Enrolment | Fully Implemented | `server/src/controllers/courses.controller.js`, `client/src/pages/CoursesPage.jsx`, `CourseDetailPage.jsx` |
| **Attendance** | Daily Attendance Tracking | Fully Implemented | `server/src/controllers/attendance.controller.js`, `client/src/pages/AttendancePage.jsx` |
| **Exams** | Exam Scheduling & Grading | Fully Implemented | `server/src/controllers/exams.controller.js`, `client/src/pages/ExamsPage.jsx`, `ExamDetailPage.jsx` |
| **Assignments** | Assignment Creation & Submissions | Fully Implemented | `server/src/controllers/assignments.controller.js`, `client/src/pages/AssignmentsPage.jsx`, `AssignmentDetailPage.jsx` |
| **Materials** | Learning Resources & Uploads | Fully Implemented | `server/src/controllers/materials.controller.js`, `client/src/pages/MaterialsPage.jsx` |
| **Notifications** | Real-time Alerts & Unread Badge | Fully Implemented | `server/src/controllers/notifications.controller.js`, `client/src/pages/NotificationsPage.jsx` |
| **Reports** | Platform & Institution Analytics | Fully Implemented | `server/src/controllers/reports.controller.js`, `client/src/pages/ReportsPage.jsx` |
| **Profile** | User Profile & Password Change | Fully Implemented | `server/src/controllers/me.controller.js`, `client/src/pages/ProfilePage.jsx` |
