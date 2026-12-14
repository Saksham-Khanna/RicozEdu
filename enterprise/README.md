# RicozEdu — Enterprise Education Management Platform

Multi-institution SaaS for managing students, teachers, courses, attendance, examinations, learning content and analytics, with five role-based experiences.

## Architecture decisions

The sandbox this project was built in ships a **Next.js (App Router) + PostgreSQL (Drizzle ORM)** runtime, so the requested MERN design was mapped onto the closest maintainable equivalent instead of running a second Node/Mongo stack:

| Requested | Implemented |
| --- | --- |
| React + Vite + React Router | React 19 on Next.js App Router (file-based routing, client components for interactive screens) |
| Express REST API | Next.js route handlers under `src/app/api/**` (RESTful, JSON envelope `{ success, data, meta? }` / `{ success:false, error }`) |
| MongoDB + Mongoose | PostgreSQL + Drizzle ORM (`src/db/schema.ts`) – relational integrity, unique indexes, foreign keys, cascades |
| JWT + bcrypt | `jose` HS256 JWT in an **httpOnly** cookie, `bcryptjs` hashes |
| Axios | Small typed fetch client (`src/lib/api.ts`) with `useApi` / `useList` hooks |
| Tailwind, Lucide, Recharts | Same |

### Layers
- `src/db/schema.ts` – models: institutions, users, password_resets, departments, academic_sessions, teachers, students, parent_students, courses, subjects, enrolments, attendance, examinations, results, assignments, submissions, materials, notifications, activity_logs.
- `src/lib/server/` – `http.ts` (route wrapper, auth + role check, centralised error handling, pagination, rate-limit), `auth.ts` (JWT/cookies), `scope.ts` (row-level visibility per role), `guards.ts`, `people.ts`/`accounts.ts` (registration services), `services.ts` (notifications, audit log, zod helpers), `bootstrap.ts`.
- `src/app/api/**` – controllers/routes. `src/components/**` – reusable UI kit (tables, modals, schema-driven forms, confirm dialogs, toasts, charts). `src/app/(app)/**` – protected screens, `src/app/(auth)/**` – public auth screens.

### Multi-tenancy & security
- Every tenant table carries `institution_id`; every query filters on the **server-side session's** institution – never on a client value. Cross-institution ids return 404.
- Roles are enforced in `route(roles, handler)` for every endpoint, plus object-level checks (`requireCourse`, `requireStudent`): teachers only touch their assigned courses, students only themselves, parents only linked children.
- Suspended institutions cannot sign in and existing sessions stop working (the session is re-validated against the database on each request).
- Passwords hashed with bcrypt, never returned; zod validation on every body; rate limiting on login/register/forgot/reset; unique-constraint errors mapped to 409.
- Grades are computed on the server; marks are range-checked; results are hidden from students/parents until published.

## Roles
Super Admin · Institution Admin · Teacher · Student · Parent — each has its own navigation, dashboard and permissions.

## Running
```
npm run build && npm start      # DATABASE_URL must point to Postgres
npx drizzle-kit push            # applies schema
```
On first start (`/api/health`) the platform ensures a Super Admin exists and – if the database is empty – loads a demo tenant set. Set `SEED_DEMO=false` in production to skip demo data.

### Environment variables
| Var | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection |
| `JWT_SECRET` | **Set in production.** Signing key for session tokens |
| `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` | Initial platform administrator (defaults `superadmin@ricozedu.com` / `Admin@12345` – change immediately) |
| `SEED_DEMO` | `false` disables demo data |
| `COOKIE_SECURE` | `true` when served over HTTPS |
| `SMTP_HOST` | When unset, password-reset links are shown on screen (development mailer); when set, links are only logged server-side – wire a transport in `forgot-password/route.ts` |

### Demo logins (password `Password@123`, super admin `Admin@12345`)
`superadmin@ricozedu.com`, `admin@nbu.edu`, `teacher@nbu.edu`, `student@nbu.edu`, `parent@nbu.edu` (Northbridge University). `admin@lakeview.edu` demonstrates tenant isolation.

## Notes / known scope decisions
- Assignment "uploads" and learning materials are stored as links (Drive, S3, etc.) – plug an object-storage provider into `materials`/`submissions.fileUrl` for binary uploads.
- Attendance percentage counts *late* as attended.
- Downloadable reports are generated as CSV.
