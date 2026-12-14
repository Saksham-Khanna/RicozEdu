# 04 — User Roles & Permissions Matrix: RicozEdu

## Overview
RicozEdu enforces role-based access control (RBAC) across five distinct roles, coupled with multi-tenant data isolation (`institutionId`).

| Role | Scope | Accessible Pages / Routes | Key Actions Permitted | Restrictions |
| :--- | :--- | :--- | :--- | :--- |
| **Super Admin** | Global / Platform | `/dashboard`, `/institutions`, `/reports`, `/notifications`, `/profile` | Onboard institutions, suspend/activate tenants, view global activity logs. | Cannot access tenant academic courses or student grades directly. |
| **Institution Admin** | Tenant (`institutionId`) | `/dashboard`, `/students`, `/teachers`, `/departments`, `/courses`, `/attendance`, `/exams`, `/assignments`, `/materials`, `/reports`, `/institution`, `/notifications`, `/profile` | Manage institutional users, courses, exams, departments, and settings. | Restricted strictly to their own institution's data. |
| **Teacher** | Tenant (`institutionId`) | `/dashboard`, `/courses`, `/students`, `/attendance`, `/exams`, `/assignments`, `/materials`, `/reports`, `/notifications`, `/profile` | Mark attendance, grade exams/assignments, manage assigned courses. | Cannot create departments or register institution admins. |
| **Student** | Tenant (`institutionId`) | `/dashboard`, `/courses`, `/assignments`, `/materials`, `/exams`, `/attendance`, `/reports`, `/notifications`, `/profile` | View enrolled courses, submit assignments, view personal grades and attendance. | Read-only access to academic records; cannot modify grades or attendance. |
| **Parent** | Tenant (`institutionId`) | `/dashboard`, `/students` (linked), `/attendance`, `/exams`, `/assignments`, `/reports`, `/notifications`, `/profile` | View linked children's attendance, grades, and academic performance. | Cannot edit student records or enrol in courses. |
