import bcrypt from "bcryptjs";
import { User } from "../models/user.model.js";
import { Institution } from "../models/institution.model.js";
import { Department } from "../models/department.model.js";
import { AcademicSession } from "../models/academicSession.model.js";
import { Teacher } from "../models/teacher.model.js";
import { Student } from "../models/student.model.js";
import { ParentStudent } from "../models/parentStudent.model.js";
import { Course } from "../models/course.model.js";
import { Subject } from "../models/subject.model.js";
import { Enrolment } from "../models/enrolment.model.js";
import { Attendance } from "../models/attendance.model.js";
import { Examination } from "../models/examination.model.js";
import { Result } from "../models/result.model.js";
import { Assignment } from "../models/assignment.model.js";
import { Submission } from "../models/submission.model.js";
import { Material } from "../models/material.model.js";
import { Notification } from "../models/notification.model.js";
import { ActivityLog } from "../models/activityLog.model.js";

export async function ensureBootstrap() {
  try {
    const email = (process.env.SUPERADMIN_EMAIL || "superadmin@ricozedu.com").toLowerCase();
    const existingSa = await User.findOne({ email });
    if (!existingSa) {
      const passwordHash = await bcrypt.hash(process.env.SUPERADMIN_PASSWORD || "Admin@12345", 10);
      await User.create({
        email,
        name: "Platform Administrator",
        role: "super_admin",
        passwordHash,
        status: "active",
      });
    }

    if (process.env.SEED_DEMO === "true") {
      const demoAdmin = await User.findOne({ email: "admin@nbu.edu" });
      if (!demoAdmin) {
        await seedDemo();
      }
    }
  } catch (e) {
    console.error("[bootstrap] failed", e);
  }
}

function gradeFor(marks, total) {
  const pct = total > 0 ? (marks / total) * 100 : 0;
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 40) return "D";
  return "F";
}

function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dayISO = (offset) => new Date(Date.now() + offset * 86400_000).toISOString().slice(0, 10);
const ago = (days) => new Date(Date.now() - days * 86400_000);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

async function seedDemo() {
  const rand = rng(42);
  const hash = await bcrypt.hash("Password@123", 10);
  const y = new Date().getFullYear();
  const yy = String(y).slice(2);

  const insts = await Institution.insertMany([
    { name: "Northbridge University", code: "NBU", type: "university", email: "info@nbu.edu", phone: "+44 20 7946 0100", city: "London", country: "United Kingdom", website: "https://nbu.edu", plan: "premium", subscriptionEnds: ago(-300), createdAt: ago(160) },
    { name: "Lakeview College", code: "LVC", type: "college", email: "hello@lakeview.edu", city: "Toronto", country: "Canada", plan: "standard", subscriptionEnds: ago(-120), createdAt: ago(95) },
    { name: "Summit Technical Institute", code: "STI", type: "institute", email: "office@summit.edu", city: "Denver", country: "United States", plan: "trial", subscriptionEnds: ago(-9), createdAt: ago(40) },
    { name: "Greenfield Academy", code: "GFA", type: "school", email: "admin@greenfield.edu", city: "Dublin", country: "Ireland", plan: "standard", status: "suspended", subscriptionEnds: ago(5), createdAt: ago(20) },
  ]);
  const [nbu, lvc, sti, gfa] = insts;

  const mkUser = (institutionId, email, name, role, phone, created) => ({
    institutionId: institutionId || null,
    email,
    name,
    role,
    phone: phone || null,
    passwordHash: hash,
    createdAt: created || ago(Math.floor(rand() * 150)),
  });

  await User.insertMany([
    mkUser(nbu._id, "admin@nbu.edu", "Helena Marsh", "institution_admin", "+44 20 7946 0101", ago(160)),
    mkUser(lvc._id, "admin@lakeview.edu", "Peter Gallagher", "institution_admin"),
    mkUser(sti._id, "admin@summit.edu", "Monica Reyes", "institution_admin"),
    mkUser(gfa._id, "admin@greenfield.edu", "Sean Murphy", "institution_admin"),
  ]);
  const adminNbu = await User.findOne({ email: "admin@nbu.edu" });

  await AcademicSession.insertMany([
    { institutionId: nbu._id, name: `${y - 1}/${y}`, startDate: `${y - 1}-01-01`, endDate: `${y - 1}-12-31`, isCurrent: false },
    { institutionId: nbu._id, name: `${y}/${y + 1}`, startDate: `${y}-01-01`, endDate: `${y}-12-31`, isCurrent: true },
    { institutionId: lvc._id, name: `${y}/${y + 1}`, startDate: `${y}-01-01`, endDate: `${y}-12-31`, isCurrent: true },
  ]);
  const sessions = await AcademicSession.find({ institutionId: nbu._id });
  const session = sessions[1];

  const depts = await Department.insertMany([
    { institutionId: nbu._id, name: "Computer Science", code: "CS", headName: "Prof. Daniel Okafor", description: "Software, data and computing systems." },
    { institutionId: nbu._id, name: "Business Administration", code: "BUS", headName: "Dr. Sarah Lin", description: "Management, marketing and finance." },
    { institutionId: nbu._id, name: "Engineering", code: "ENG", headName: "Prof. Marcus Reed", description: "Applied mathematics and engineering practice." },
    { institutionId: lvc._id, name: "Liberal Arts", code: "ART", headName: "Dr. Elaine Foster" },
  ]);
  const [dCS, dBUS, dENG] = depts;

  const tDefs = [
    ["teacher@nbu.edu", "Daniel Okafor", dCS._id, "PhD Computer Science", "Algorithms & Systems", 12],
    ["sarah.lin@nbu.edu", "Sarah Lin", dBUS._id, "PhD Management Studies", "Marketing Strategy", 9],
    ["marcus.reed@nbu.edu", "Marcus Reed", dENG._id, "MSc Applied Mathematics", "Numerical Methods", 15],
    ["priya.nair@nbu.edu", "Priya Nair", dCS._id, "MSc Data Engineering", "Databases", 6],
  ];
  await User.insertMany(tDefs.map((t) => mkUser(nbu._id, t[0], t[1], "teacher", undefined, ago(150))));
  const tUsers = await User.find({ role: "teacher", institutionId: nbu._id });

  const teacherRows = await Teacher.insertMany(
    tDefs.map((t, i) => ({
      institutionId: nbu._id,
      userId: tUsers.find((u) => u.email === t[0])._id,
      employeeCode: `NBU-T-${String(i + 1).padStart(3, "0")}`,
      departmentId: t[2],
      qualification: t[3],
      specialization: t[4],
      experienceYears: t[5],
      joinDate: dayISO(-(400 + i * 120)),
    }))
  );

  const names = ["Amara Collins", "Leo Collins", "Noah Bennett", "Sofia Alvarez", "Ethan Park", "Isla Thompson", "Mateo Rossi", "Zara Khan", "Lucas Meyer", "Chloe Dubois", "Omar Haddad", "Ava Johansson", "Jonas Weber", "Mei Tanaka", "Kwame Mensah", "Freya Larsen", "Rafael Costa", "Nina Petrova", "Arjun Mehta", "Hannah Clarke", "Diego Herrera", "Layla Aziz", "Tobias Frank", "Grace Okoye"];
  const emailOf = (n, i) => (i === 0 ? "student@nbu.edu" : `${n.toLowerCase().replace(" ", ".")}@students.nbu.edu`);
  await User.insertMany(names.map((n, i) => mkUser(nbu._id, emailOf(n, i), n, "student", `+44 7700 9000${String(i).padStart(2, "0")}`)));
  const sUsers = await User.find({ role: "student", institutionId: nbu._id });
  const deptCycle = [dCS._id, dBUS._id, dENG._id];

  const studentRows = await Student.insertMany(
    names.map((n, i) => ({
      institutionId: nbu._id,
      userId: sUsers.find((u) => u.email === emailOf(n, i))._id,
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
    }))
  );

  await User.create(mkUser(nbu._id, "parent@nbu.edu", "Robert Collins", "parent", "+44 7700 800000"));
  const parentUser = await User.findOne({ email: "parent@nbu.edu" });
  await ParentStudent.insertMany([
    { institutionId: nbu._id, parentUserId: parentUser._id, studentId: studentRows[0]._id, relationship: "father" },
    { institutionId: nbu._id, parentUserId: parentUser._id, studentId: studentRows[1]._id, relationship: "father" },
  ]);

  const cDefs = [
    ["CS101", "Introduction to Programming", dCS._id, 0, "Mon,Wed,Fri,Sat", "09:00", "10:30", "Lab 2"],
    ["CS201", "Data Structures & Algorithms", dCS._id, 0, "Tue,Thu,Sun", "11:00", "12:30", "Room B14"],
    ["BUS110", "Principles of Management", dBUS._id, 1, "Mon,Wed", "13:00", "14:30", "Hall A"],
    ["BUS220", "Marketing Analytics", dBUS._id, 1, "Tue,Fri", "10:00", "11:30", "Room C03"],
    ["ENG150", "Engineering Mathematics", dENG._id, 2, "Mon,Thu", "08:30", "10:00", "Room E21"],
    ["CS310", "Database Systems", dCS._id, 3, "Wed,Fri", "14:00", "15:30", "Lab 4"],
  ];
  const courseRows = await Course.insertMany(
    cDefs.map((c) => ({
      institutionId: nbu._id,
      departmentId: c[2],
      sessionId: session._id,
      teacherId: teacherRows[c[3]]._id,
      code: c[0],
      name: c[1],
      description: `${c[1]} — core module.`,
      credits: 4,
      capacity: 60,
      scheduleDays: c[4],
      startTime: c[5],
      endTime: c[6],
      room: c[7],
      status: "active",
    }))
  );

  const subjectNames = ["Foundations", "Core Concepts", "Applied Methods", "Case Studies", "Review & Capstone"];
  const subjectDocs = [];
  courseRows.forEach((c, ci) => {
    subjectNames.forEach((s, i) => {
      subjectDocs.push({
        institutionId: nbu._id,
        courseId: c._id,
        name: s,
        code: `M${i + 1}`,
        description: `Module ${i + 1} of ${c.code}`,
        hours: 8 + i * 2,
        orderNo: i + 1,
        progress: i < 2 + (ci % 2) ? "completed" : i === 2 + (ci % 2) ? "in_progress" : "pending",
      });
    });
  });
  await Subject.insertMany(subjectDocs);

  const enrolDocs = [];
  studentRows.forEach((s, i) => {
    for (const k of [i % 6, (i + 1) % 6, (i + 2) % 6]) {
      enrolDocs.push({ institutionId: nbu._id, studentId: s._id, courseId: courseRows[k]._id });
    }
  });
  const enrolRows = await Enrolment.insertMany(enrolDocs);

  const attDocs = [];
  for (const e of enrolRows) {
    const course = courseRows.find((c) => c._id.equals(e.courseId));
    const sIdx = studentRows.findIndex((s) => s._id.equals(e.studentId));
    const poor = sIdx % 7 === 3;
    for (let d = 14; d >= 0; d--) {
      const date = dayISO(-d);
      const wk = DAYS[new Date(date + "T00:00:00Z").getUTCDay()];
      if (!course.scheduleDays?.includes(wk)) continue;
      const r = rand();
      const status = poor ? (r < 0.5 ? "absent" : r < 0.65 ? "late" : "present") : r < 0.07 ? "late" : r < 0.17 ? "absent" : "present";
      const teacherObj = teacherRows.find((t) => t._id.equals(course.teacherId));
      attDocs.push({
        institutionId: nbu._id,
        courseId: e.courseId,
        studentId: e.studentId,
        date,
        status,
        markedBy: teacherObj ? teacherObj.userId : null,
      });
    }
  }
  await Attendance.insertMany(attDocs);

  const examRows = await Examination.insertMany([
    ...courseRows.map((c) => ({ institutionId: nbu._id, courseId: c._id, title: `${c.code} Midterm`, type: "midterm", examDate: dayISO(-20), totalMarks: 100, status: "published", description: "Covers modules 1–2.", createdBy: adminNbu._id })),
    ...courseRows.map((c, i) => ({ institutionId: nbu._id, courseId: c._id, title: `${c.code} Final Examination`, type: "final", examDate: dayISO(12 + i * 3), totalMarks: 100, status: "scheduled", description: "Comprehensive final assessment.", createdBy: adminNbu._id })),
    { institutionId: nbu._id, courseId: courseRows[0]._id, title: "CS101 Quiz 3", type: "quiz", examDate: dayISO(-6), totalMarks: 20, status: "graded", description: "Short quiz on loops.", createdBy: adminNbu._id },
  ]);

  const resDocs = [];
  for (const ex of examRows.filter((x) => x.status !== "scheduled")) {
    for (const e of enrolRows.filter((x) => x.courseId.equals(ex.courseId))) {
      const marks = Math.round(ex.totalMarks * (0.35 + rand() * 0.6));
      resDocs.push({
        institutionId: nbu._id,
        examId: ex._id,
        studentId: e.studentId,
        marks,
        grade: gradeFor(marks, ex.totalMarks),
      });
    }
  }
  await Result.insertMany(resDocs);

  const asgRows = await Assignment.insertMany([
    ...courseRows.map((c) => ({ institutionId: nbu._id, courseId: c._id, title: `${c.code}: Practical Exercise 1`, description: "Complete the exercise set.", dueDate: dayISO(-5), maxMarks: 50, createdBy: adminNbu._id })),
    ...courseRows.map((c, i) => ({ institutionId: nbu._id, courseId: c._id, title: `${c.code}: Project Brief`, description: "Individual project.", resourceUrl: "https://example.com/brief.pdf", dueDate: dayISO(4 + i * 2), maxMarks: 100, createdBy: adminNbu._id })),
  ]);

  const subDocs = [];
  for (const a of asgRows) {
    const past = a.dueDate < dayISO(0);
    for (const e of enrolRows.filter((x) => x.courseId.equals(a.courseId))) {
      if (rand() > (past ? 0.8 : 0.25)) continue;
      const graded = past && rand() > 0.45;
      subDocs.push({
        institutionId: nbu._id,
        assignmentId: a._id,
        studentId: e.studentId,
        content: "Please find my completed work attached.",
        fileUrl: "https://example.com/student-work",
        status: graded ? "graded" : "submitted",
        marks: graded ? Math.round(a.maxMarks * (0.5 + rand() * 0.45)) : null,
        feedback: graded ? "Good structure." : null,
        submittedAt: ago(past ? 6 : 1),
        gradedAt: graded ? ago(2) : null,
      });
    }
  }
  await Submission.insertMany(subDocs);

  await Material.insertMany(
    courseRows.flatMap((c) => [
      { institutionId: nbu._id, courseId: c._id, title: `${c.code} Handbook`, kind: "document", url: "https://example.com/handbook.pdf", description: "Syllabus.", uploadedBy: adminNbu._id },
      { institutionId: nbu._id, courseId: c._id, title: `${c.code} Lecture Recording`, kind: "video", url: "https://example.com/lecture", description: "Intro.", uploadedBy: adminNbu._id },
    ])
  );

  const lvcAdmin = await User.findOne({ email: "admin@lakeview.edu" });
  const lvcDept = await Department.findOne({ institutionId: lvc._id });
  const lvcStudents = ["Emma Wilson", "Liam Chen", "Olivia Martin"];
  await User.insertMany(lvcStudents.map((n) => mkUser(lvc._id, `${n.toLowerCase().replace(" ", ".")}@lakeview.edu`, n, "student")));
  const lvcUsers = await User.find({ institutionId: lvc._id });
  await Student.insertMany(
    lvcStudents.map((n, i) => ({
      institutionId: lvc._id,
      userId: lvcUsers.find((u) => u.email.startsWith(n.toLowerCase().replace(" ", ".")))._id,
      studentCode: `LVC-${yy}-${String(i + 1).padStart(4, "0")}`,
      departmentId: lvcDept._id,
      admissionDate: dayISO(-30),
    }))
  );

  const studentUser = sUsers.find((u) => u.email === "student@nbu.edu");
  const teacherUser = tUsers.find((u) => u.email === "teacher@nbu.edu");

  const notes = (userId, list) =>
    list.map(([type, title, message, link], i) => ({ institutionId: nbu._id, userId, type, title, message, link: link || null, createdAt: ago(i * 0.7 + 0.1) }));

  await Notification.insertMany([
    ...notes(studentUser._id, [
      ["assignment", "New assignment", "CS101: Project Brief is due soon.", "/assignments"],
      ["exam", "Results published", "Results for CS101 Midterm are available.", "/exams"],
      ["attendance", "Attendance reminder", "Keep attendance above 75%.", "/attendance"],
      ["announcement", "Welcome", `Classes for ${y}/${y + 1} are under way.`],
    ]),
    ...notes(parentUser._id, [
      ["exam", "Results published", "Midterm results available.", "/reports"],
      ["attendance", "Attendance update", "Records updated.", "/attendance"],
    ]),
    ...notes(teacherUser._id, [
      ["assignment", "New submission", "Amara Collins submitted work.", "/assignments"],
      ["system", "Course assigned", "Assigned to CS201.", "/courses"],
    ]),
    ...notes(adminNbu._id, [
      ["system", "Subscription active", "Premium plan active.", "/institution"],
      ["announcement", "Platform update", "RicozEdu updated."],
    ]),
  ]);

  await ActivityLog.insertMany([
    { institutionId: nbu._id, userId: adminNbu._id, action: "Institution registered", entity: "institution", details: "Northbridge University", createdAt: ago(160) },
    { institutionId: lvc._id, userId: lvcAdmin._id, action: "Institution registered", entity: "institution", details: "Lakeview College", createdAt: ago(95) },
    { institutionId: sti._id, userId: null, action: "Institution created", entity: "institution", details: "Summit Technical Institute", createdAt: ago(40) },
    { institutionId: gfa._id, userId: null, action: "Institution suspended", entity: "institution", details: "Greenfield Academy", createdAt: ago(5) },
    { institutionId: nbu._id, userId: adminNbu._id, action: "Course created", entity: "course", details: "CS310", createdAt: ago(30) },
    { institutionId: nbu._id, userId: teacherUser._id, action: "Attendance marked", entity: "attendance", details: "CS101", createdAt: ago(2) },
  ]);
}
