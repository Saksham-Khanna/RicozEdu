# 07 — Technical Architecture & API Overview: RicozEdu

## 1. System Architecture Overview
RicozEdu is architected as a modern **MERN stack** application with decoupled frontend and backend services:
- **Frontend (`client/`)**: Single-Page Application (SPA) built with React.js 19, Vite, Tailwind CSS (v4), React Router (v7), and Recharts. Communicates with the backend via REST APIs using `fetch`/Axios with credentials included.
- **Backend (`server/`)**: REST API server built with Node.js and Express.js. Implements middleware for JWT cookie authentication (`ricoz_token`), role authorization, and centralized error handling.
- **Database (`MongoDB`)**: Managed via Mongoose ODM. Enforces multi-tenant data isolation by indexing and filtering documents by `institutionId`.

## 2. Directory Structure
```
ricozedu/
  client/
    src/
      components/
      pages/
      layouts/
      context/
      hooks/
      services/
      utils/
  server/
    src/
      config/
      models/
      controllers/
      routes/
      middleware/
      services/
      utils/
```

## 3. Core API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Authenticates user and sets JWT cookie |
| `POST` | `/api/auth/register` | Registers new institution and admin |
| `POST` | `/api/auth/logout` | Clears session cookie |
| `GET` | `/api/me` | Returns current authenticated user |
| `GET` | `/api/dashboard` | Returns role-tailored dashboard metrics |
| `GET/POST` | `/api/students` | List or register students |
| `GET/POST` | `/api/teachers` | List or register teachers |
| `GET/POST` | `/api/courses` | List or create courses |
| `GET/POST` | `/api/exams` | List or schedule examinations |
| `GET/POST` | `/api/attendance` | Record or view attendance |
| `GET/POST` | `/api/assignments` | List or create assignments |
| `GET` | `/api/notifications` | User notifications and unread count |
