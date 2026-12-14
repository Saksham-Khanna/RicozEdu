import bcrypt from "bcryptjs";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  academicSessions,
  activityLogs,
  assignments,
  attendance,
  courses,
  departments,
  enrolments,
  examinations,
  institutions,
  materials,
  notifications,
  parentStudents,
  results,
  students,
  subjects,
  submissions,
  teachers,
  users,
} from "@/db/schema";
import { gradeFor } from "@/lib/shared";

let started: Promise<void> | null = null;

/**
 * Idempotent platform bootstrap:
 *  1. guarantees a Super Admin exists (credentials from SUPERADMIN_EMAIL / SUPERADMIN_PASSWORD)
 *  2. on a completely empty platform, loads an optional demo tenant set (disable with SEED_DEMO=false)
 */
export function ensureBootstrap(): Promise<void> {
  if (!started) {
    started = run().catch((e) => {
      started = null;
      console.error("[bootstrap] failed", e);
    });
  }
  return started;
}

async function run() {
  const [sa] = await db.select({ id: users.id }).from(users).where(eq(users.role, "super_admin")).limit(1);
  if (!sa) {
    await db.insert(users).values({
      email: (process.env.SUPERADMIN_EMAIL || "superadmin@ricozedu.com").toLowerCase(),
      name: "Platform Administrator",
      role: "super_admin",
      passwordHash: await bcrypt.hash(process.env.SUPERADMIN_PASSWORD || "Admin@12345", 10),
    });
  }
  if (process.env.SEED_DEMO === "false") return;
  const [{ n }] = await db.select({ n: count() }).from(institutions);
  if (Number(n) === 0) await seedDemo();
}

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dayISO = (offset: number) => new Date(Date.now() + offset * 86400_000).toISOString().slice(0, 10);
const ago = (days: number) => new Date(Date.now() - days * 86400_000);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

async function chunked<T>(rows: T[], fn: (c: T[]) => Promise<unknown>, size = 400) {
  for (let i = 0; i < rows.length; i += size) await fn(rows.slice(i, i + size));
}

async function seedDemo() {
  const rand = rng(42);
  const hash = await bcrypt.hash("Password@123", 10);
  const y = new Date().getFullYear();
  const yy = String(y).slice(2);

  /* ---- institutions ---- */
  const insts = await db
    .insert(institutions)
    .values([
      { name: "Northbridge University", code: "NBU", type: "university", email: "info@nbu.edu", phone: "+44 20 7946 0100", city: "London", country: "United Kingdom", website: "https://nbu.edu", plan: "premium", subscriptionEnds: ago(-300), createdAt: ago(160) },
      { name: "Lakeview College", code: "LVC", type: "college", email: "hello@lakeview.edu", city: "Toronto", country: "Canada", plan: "standard", subscriptionEnds: ago(-120), createdAt: ago(95) },
      { name: "Summit Technical Institute", code: "STI", type: "institute", email: "office@summit.edu", city: "Denver", country: "United States", plan: "trial", subscriptionEnds: ago(-9), createdAt: ago(40) },
      { name: "Greenfield Academy", code: "GFA", type: "school", email: "admin@greenfield.edu", city: "Dublin", country: "Ireland", plan: "standard", status: "suspended", subscriptionEnds: ago(5), createdAt: ago(20) },
    ])
    .returning();
  const [nbu, lvc, sti, gfa] = insts;

  const mkUser = (institutionId: number | null, email: string, name: string, role: string, phone?: string, created?: Date) => ({
    institutionId,
    email,
    name,
    role,
    phone: phone ?? null,
    passwordHash: hash,
    createdAt: created ?? ago(Math.floor(rand() * 150)),
  });

  /* ---- admins for the smaller tenants ---- */
  await db.insert(users).values([
    mkUser(nbu.id, "admin@nbu.edu", "Helena Marsh", "institution_admin", "+44 20 7946 0101", ago(160)),
    mkUser(lvc.id, "admin@lakeview.edu", "Peter Gallagher", "institution_admin"),
    mkUser(sti.id, "admin@summit.edu", "Monica Reyes", "institution_admin"),
    mkUser(gfa.id, "admin@greenfield.edu", "Sean Murphy", "institution_admin"),
  ]);
  const [adminNbu] = await db.select().from(users).where(eq(users.email, "admin@nbu.edu"));

  /* ---- sessions & departments ---- */
  await db.insert(academicSessions).values([
    { institutionId: nbu.id, name: `${y - 1}/${y}`, startDate: `${y - 1}-01-01`, endDate: `${y - 1}-12-31`, isCurrent: false },
    { institutionId: nbu.id, name: `${y}/${y + 1}`, startDate: `${y}-01-01`, endDate: `${y}-12-31`, isCurrent: true },
    { institutionId: lvc.id, name: `${y}/${y + 1}`, startDate: `${y}-01-01`, endDate: `${y}-12-31`, isCurrent: true },
  ]);
  const [session] = await db.select().from(academicSessions).where(eq(academicSessions.institutionId, nbu.id)).orderBy(academicSessions.id).offset(1).limit(1);
  const depts = await db
    .insert(departments)
    .values([
      { institutionId: nbu.id, name: "Computer Science", code: "CS", headName: "Prof. Daniel Okafor", description: "Software, data and computing systems." },
      { institutionId: nbu.id, name: "Business Administration", code: "BUS", headName: "Dr. Sarah Lin", description: "Management, marketing and finance." },
      { institutionId: nbu.id, name: "Engineering", code: "ENG", headName: "Prof. Marcus Reed", description: "Applied mathematics and engineering practice." },
      { institutionId: lvc.id, name: "Liberal Arts", code: "ART", headName: "Dr. Elaine Foster" },
    ])
    .returning();
  const [dCS, dBUS, dENG] = depts;

  /* ---- teachers ---- */
  const tDefs = [
    ["teacher@nbu.edu", "Daniel Okafor", dCS.id, "PhD Computer Science", "Algorithms & Systems", 12],
    ["sarah.lin@nbu.edu", "Sarah Lin", dBUS.id, "PhD Management Studies", "Marketing Strategy", 9],
    ["marcus.reed@nbu.edu", "Marcus Reed", dENG.id, "MSc Applied Mathematics", "Numerical Methods", 15],
    ["priya.nair@nbu.edu", "Priya Nair", dCS.id, "MSc Data Engineering", "Databases", 6],
  ] as const;
  await db.insert(users).values(tDefs.map((t) => mkUser(nbu.id, t[0], t[1], "teacher", undefined, ago(150))));
  const tUsers = await db.select().from(users).where(eq(users.role, "teacher"));
  const teacherRows = await db
    .insert(teachers)
    .values(
      tDefs.map((t, i) => ({
        institutionId: nbu.id,
        userId: tUsers.find((u) => u.email === t[0])!.id,
        employeeCode: `NBU-T-${String(i + 1).padStart(3, "0")}`,
        departmentId: t[2],
        qualification: t[3],
        specialization: t[4],
        experienceYears: t[5],
        joinDate: dayISO(-(400 + i * 120)),
        createdAt: ago(150),
      })),
    )
    .returning();

  /* ---- students ---- */
  const names = ["Amara Collins", "Leo Collins", "Noah Bennett", "Sofia Alvarez", "Ethan Park", "Isla Thompson", "Mateo Rossi", "Zara Khan", "Lucas Meyer", "Chloe Dubois", "Omar Haddad", "Ava Johansson", "Jonas Weber", "Mei Tanaka", "Kwame Mensah", "Freya Larsen", "Rafael Costa", "Nina Petrova", "Arjun Mehta", "Hannah Clarke", "Diego Herrera", "Layla Aziz", "Tobias Frank", "Grace Okoye"];
  const emailOf = (n: string, i: number) => (i === 0 ? "student@nbu.edu" : `${n.toLowerCase().replace(" ", ".")}@students.nbu.edu`);
  await db.insert(users).values(names.map((n, i) => mkUser(nbu.id, emailOf(n, i), n, "student", `+44 7700 9000${String(i).padStart(2, "0")}`)));
  const sUsers = await db.select().from(users).where(eq(users.role, "student"));
  const deptCycle = [dCS.id, dBUS.id, dENG.id];
  const studentRows = await db
    .insert(students)
    .values(
      names.map((n, i) => ({
        institutionId: nbu.id,
        userId: sUsers.find((u) => u.email === emailOf(n, i))!.id,
        studentCode: `NBU-${yy}-${String(i + 1).padStart(4, "0")}`,
        departmentId: deptCycle[i % 3],
        dateOfBirth: `${y - 20 + (i % 4)}-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 27) + 1).padStart(2, "0")}`,
        gender: i % 2 === 0 ? "female" : "male",
        address: `${10 + i} Riverside Avenue, London`,
        guardianName: n.split(" ")[1] + " Family",
        guardianPhone: `+44 7700 8000${String(i).padStart(2, "0")}`,
        guardianEmail: i < 2 ? "parent@nbu.edu" : null,
        admissionDate: dayISO(-(60 + i * 5)),
        status: i === 21 ? "inactive" : i === 23 ? "suspended" : "active",
        createdAt: ago(Math.floor(rand() * 150)),
      })),
    )
    .returning();

  /* ---- parent ---- */
  await db.insert(users).values(mkUser(nbu.id, "parent@nbu.edu", "Robert Collins", "parent", "+44 7700 800000"));
  const [parentUser] = await db.select().from(users).where(eq(users.email, "parent@nbu.edu"));
  await db.insert(parentStudents).values([
    { institutionId: nbu.id, parentUserId: parentUser.id, studentId: studentRows[0].id, relationship: "father" },
    { institutionId: nbu.id, parentUserId: parentUser.id, studentId: studentRows[1].id, relationship: "father" },
  ]);

  /* ---- courses ---- */
  const cDefs = [
    ["CS101", "Introduction to Programming", dCS.id, 0, "Mon,Wed,Fri,Sat", "09:00", "10:30", "Lab 2"],
    ["CS201", "Data Structures & Algorithms", dCS.id, 0, "Tue,Thu,Sun", "11:00", "12:30", "Room B14"],
    ["BUS110", "Principles of Management", dBUS.id, 1, "Mon,Wed", "13:00", "14:30", "Hall A"],
    ["BUS220", "Marketing Analytics", dBUS.id, 1, "Tue,Fri", "10:00", "11:30", "Room C03"],
    ["ENG150", "Engineering Mathematics", dENG.id, 2, "Mon,Thu", "08:30", "10:00", "Room E21"],
    ["CS310", "Database Systems", dCS.id, 3, "Wed,Fri", "14:00", "15:30", "Lab 4"],
  ] as const;
  const courseRows = await db
    .insert(courses)
    .values(
      cDefs.map((c) => ({
        institutionId: nbu.id,
        departmentId: c[2],
        sessionId: session.id,
        teacherId: teacherRows[c[3]].id,
        code: c[0],
        name: c[1],
        description: `${c[1]} — core module of the ${y}/${y + 1} academic session.`,
        credits: 4,
        capacity: 60,
        scheduleDays: c[4],
        startTime: c[5],
        endTime: c[6],
        room: c[7],
        status: "active",
      })),
    )
    .returning();
  const subjectNames = ["Foundations", "Core Concepts", "Applied Methods", "Case Studies", "Review & Capstone"];
  await db.insert(subjects).values(
    courseRows.flatMap((c, ci) =>
      subjectNames.map((s, i) => ({
        institutionId: nbu.id,
        courseId: c.id,
        name: `${s}`,
        code: `M${i + 1}`,
        description: `Module ${i + 1} of ${c.code}`,
        hours: 8 + i * 2,
        orderNo: i + 1,
        progress: i < 2 + (ci % 2) ? "completed" : i === 2 + (ci % 2) ? "in_progress" : "pending",
      })),
    ),
  );

  /* ---- enrolments ---- */
  const enrolRows: { institutionId: number; studentId: number; courseId: number }[] = [];
  studentRows.forEach((s, i) => {
    for (const k of [i % 6, (i + 1) % 6, (i + 2) % 6]) enrolRows.push({ institutionId: nbu.id, studentId: s.id, courseId: courseRows[k].id });
  });
  await db.insert(enrolments).values(enrolRows);

  /* ---- attendance (last 14 days on scheduled weekdays) ---- */
  const attRows: (typeof attendance.$inferInsert)[] = [];
  for (const e of enrolRows) {
    const course = courseRows.find((c) => c.id === e.courseId)!;
    const sIdx = studentRows.findIndex((s) => s.id === e.studentId);
    const poor = sIdx % 7 === 3;
    for (let d = 14; d >= 0; d--) {
      const date = dayISO(-d);
      const wk = DAYS[new Date(date + "T00:00:00Z").getUTCDay()];
      if (!course.scheduleDays?.includes(wk)) continue;
      const r = rand();
      const status = poor ? (r < 0.5 ? "absent" : r < 0.65 ? "late" : "present") : r < 0.07 ? "late" : r < 0.17 ? "absent" : "present";
      attRows.push({ institutionId: nbu.id, courseId: e.courseId, studentId: e.studentId, date, status, markedBy: tUsers.find((u) => u.id === teacherRows.find((t) => t.id === course.teacherId)!.userId)!.id });
    }
  }
  await chunked(attRows, (c) => db.insert(attendance).values(c));

  /* ---- exams & results ---- */
  const examRows = await db
    .insert(examinations)
    .values([
      ...courseRows.map((c) => ({ institutionId: nbu.id, courseId: c.id, title: `${c.code} Midterm`, type: "midterm", examDate: dayISO(-20), totalMarks: 100, status: "published", description: "Covers modules 1–2.", createdBy: adminNbu.id })),
      ...courseRows.map((c, i) => ({ institutionId: nbu.id, courseId: c.id, title: `${c.code} Final Examination`, type: "final", examDate: dayISO(12 + i * 3), totalMarks: 100, status: "scheduled", description: "Comprehensive final assessment.", createdBy: adminNbu.id })),
      { institutionId: nbu.id, courseId: courseRows[0].id, title: "CS101 Quiz 3", type: "quiz", examDate: dayISO(-6), totalMarks: 20, status: "graded", description: "Short quiz on loops.", createdBy: adminNbu.id },
    ])
    .returning();
  const resRows: (typeof results.$inferInsert)[] = [];
  for (const ex of examRows.filter((x) => x.status !== "scheduled")) {
    for (const e of enrolRows.filter((x) => x.courseId === ex.courseId)) {
      const marks = Math.round(ex.totalMarks * (0.35 + rand() * 0.6));
      resRows.push({ institutionId: nbu.id, examId: ex.id, studentId: e.studentId, marks: String(marks), grade: gradeFor(marks, ex.totalMarks) });
    }
  }
  await chunked(resRows, (c) => db.insert(results).values(c));

  /* ---- assignments & submissions ---- */
  const asgRows = await db
    .insert(assignments)
    .values([
      ...courseRows.map((c) => ({ institutionId: nbu.id, courseId: c.id, title: `${c.code}: Practical Exercise 1`, description: "Complete the exercise set and submit your answers or a link to your work.", dueDate: dayISO(-5), maxMarks: 50, createdBy: adminNbu.id })),
      ...courseRows.map((c, i) => ({ institutionId: nbu.id, courseId: c.id, title: `${c.code}: Project Brief`, description: "Individual project. Submit a short write-up with supporting links.", resourceUrl: "https://example.com/brief.pdf", dueDate: dayISO(4 + i * 2), maxMarks: 100, createdBy: adminNbu.id })),
    ])
    .returning();
  const subRows: (typeof submissions.$inferInsert)[] = [];
  for (const a of asgRows) {
    const past = a.dueDate < dayISO(0);
    for (const e of enrolRows.filter((x) => x.courseId === a.courseId)) {
      if (rand() > (past ? 0.8 : 0.25)) continue;
      const graded = past && rand() > 0.45;
      subRows.push({
        institutionId: nbu.id,
        assignmentId: a.id,
        studentId: e.studentId,
        content: "Please find my completed work attached below. I focused on the core requirements and added notes on my approach.",
        fileUrl: "https://example.com/student-work",
        status: graded ? "graded" : "submitted",
        marks: graded ? String(Math.round(a.maxMarks * (0.5 + rand() * 0.45))) : null,
        feedback: graded ? "Good structure and clear reasoning. Expand on edge cases next time." : null,
        submittedAt: ago(past ? 6 : 1),
        gradedAt: graded ? ago(2) : null,
      });
    }
  }
  await chunked(subRows, (c) => db.insert(submissions).values(c));

  /* ---- materials ---- */
  await db.insert(materials).values(
    courseRows.flatMap((c) => [
      { institutionId: nbu.id, courseId: c.id, title: `${c.code} Course Handbook`, kind: "document", url: "https://example.com/handbook.pdf", description: "Syllabus, schedule and grading policy.", uploadedBy: adminNbu.id },
      { institutionId: nbu.id, courseId: c.id, title: `${c.code} Lecture Recording — Week 1`, kind: "video", url: "https://example.com/lecture", description: "Introductory lecture.", uploadedBy: adminNbu.id },
    ]),
  );

  /* ---- lakeview (secondary tenant, shows isolation) ---- */
  const [lvcAdmin] = await db.select().from(users).where(eq(users.email, "admin@lakeview.edu"));
  const [lvcDept] = depts.filter((d) => d.institutionId === lvc.id);
  const lvcStudents = ["Emma Wilson", "Liam Chen", "Olivia Martin"];
  await db.insert(users).values(lvcStudents.map((n) => mkUser(lvc.id, `${n.toLowerCase().replace(" ", ".")}@lakeview.edu`, n, "student")));
  const lvcUsers = await db.select().from(users).where(eq(users.institutionId, lvc.id));
  await db.insert(students).values(
    lvcStudents.map((n, i) => ({
      institutionId: lvc.id,
      userId: lvcUsers.find((u) => u.email.startsWith(n.toLowerCase().replace(" ", ".")))!.id,
      studentCode: `LVC-${yy}-${String(i + 1).padStart(4, "0")}`,
      departmentId: lvcDept.id,
      admissionDate: dayISO(-30),
    })),
  );

  /* ---- notifications & activity ---- */
  const [teacherUser] = tUsers.filter((u) => u.email === "teacher@nbu.edu");
  const studentUser = sUsers.find((u) => u.email === "student@nbu.edu")!;
  const notes = (userId: number, list: [string, string, string, string?][]) =>
    list.map(([type, title, message, link], i) => ({ institutionId: nbu.id, userId, type, title, message, link: link ?? null, createdAt: ago(i * 0.7 + 0.1) }));
  await db.insert(notifications).values([
    ...notes(studentUser.id, [
      ["assignment", "New assignment", "CS101: Project Brief is due soon.", "/assignments"],
      ["exam", "Results published", "Results for CS101 Midterm are now available.", "/exams"],
      ["attendance", "Attendance reminder", "Keep your attendance above 75% in all courses.", "/attendance"],
      ["announcement", "Welcome to the new session", `Classes for ${y}/${y + 1} are under way. Check your timetable.`],
    ]),
    ...notes(parentUser.id, [
      ["exam", "Results published", "Midterm results are available for your children.", "/reports"],
      ["attendance", "Attendance update", "Attendance records were updated this week.", "/attendance"],
    ]),
    ...notes(teacherUser.id, [
      ["assignment", "New submission", "Amara Collins submitted CS101: Practical Exercise 1.", "/assignments"],
      ["system", "Course assigned", "You have been assigned to CS201.", "/courses"],
    ]),
    ...notes(adminNbu.id, [
      ["system", "Subscription active", "Your Premium plan is active.", "/institution"],
      ["announcement", "Platform update", "RicozEdu added attendance threshold alerts."],
    ]),
  ]);
  await db.insert(activityLogs).values([
    { institutionId: nbu.id, userId: adminNbu.id, action: "Institution registered", entity: "institution", details: "Northbridge University", createdAt: ago(160) },
    { institutionId: lvc.id, userId: lvcAdmin.id, action: "Institution registered", entity: "institution", details: "Lakeview College", createdAt: ago(95) },
    { institutionId: sti.id, userId: null, action: "Institution created", entity: "institution", details: "Summit Technical Institute", createdAt: ago(40) },
    { institutionId: gfa.id, userId: null, action: "Institution suspended", entity: "institution", details: "Greenfield Academy — subscription lapsed", createdAt: ago(5) },
    { institutionId: nbu.id, userId: adminNbu.id, action: "Course created", entity: "course", details: "CS310 — Database Systems", createdAt: ago(30) },
    { institutionId: nbu.id, userId: teacherUser.id, action: "Attendance marked", entity: "attendance", details: "CS101 · 8 students", createdAt: ago(2) },
    { institutionId: nbu.id, userId: teacherUser.id, action: "Results published", entity: "exam", details: "CS101 Midterm", createdAt: ago(1) },
    { institutionId: nbu.id, userId: adminNbu.id, action: "Student registered", entity: "student", details: "Grace Okoye", createdAt: ago(0.5) },
  ]);
  console.log("[bootstrap] demo data loaded");
}
