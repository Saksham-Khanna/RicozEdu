import {
  pgTable,
  serial,
  integer,
  text,
  timestamp,
  date,
  boolean,
  numeric,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Platform level                                                      */
/* ------------------------------------------------------------------ */

export const institutions = pgTable(
  "institutions",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    code: text("code").notNull(),
    type: text("type").notNull().default("college"), // school | college | university | institute
    email: text("email"),
    phone: text("phone"),
    address: text("address"),
    city: text("city"),
    country: text("country"),
    website: text("website"),
    status: text("status").notNull().default("active"), // active | suspended | pending
    plan: text("plan").notNull().default("trial"), // trial | standard | premium
    subscriptionEnds: timestamp("subscription_ends"),
    // academic configuration
    attendanceThreshold: integer("attendance_threshold").notNull().default(75),
    passPercentage: integer("pass_percentage").notNull().default(40),
    gradingScheme: text("grading_scheme").notNull().default("letter"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("institutions_code_uq").on(t.code)],
);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").references(() => institutions.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    role: text("role").notNull(), // super_admin | institution_admin | teacher | student | parent
    phone: text("phone"),
    bio: text("bio"),
    status: text("status").notNull().default("active"), // active | suspended
    lastLoginAt: timestamp("last_login_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_uq").on(t.email), index("users_inst_idx").on(t.institutionId, t.role)],
);

export const passwordResets = pgTable("password_resets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Institution level                                                   */
/* ------------------------------------------------------------------ */

export const departments = pgTable(
  "departments",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    headName: text("head_name"),
    description: text("description"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("departments_inst_code_uq").on(t.institutionId, t.code)],
);

export const academicSessions = pgTable(
  "academic_sessions",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    isCurrent: boolean("is_current").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_inst_idx").on(t.institutionId)],
);

export const teachers = pgTable(
  "teachers",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    employeeCode: text("employee_code").notNull(),
    departmentId: integer("department_id").references(() => departments.id, { onDelete: "set null" }),
    qualification: text("qualification"),
    specialization: text("specialization"),
    experienceYears: integer("experience_years").notNull().default(0),
    employmentStatus: text("employment_status").notNull().default("active"), // active | on_leave | resigned
    joinDate: date("join_date"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("teachers_inst_code_uq").on(t.institutionId, t.employeeCode),
    uniqueIndex("teachers_user_uq").on(t.userId),
  ],
);

export const students = pgTable(
  "students",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    studentCode: text("student_code").notNull(),
    departmentId: integer("department_id").references(() => departments.id, { onDelete: "set null" }),
    dateOfBirth: date("date_of_birth"),
    gender: text("gender"),
    address: text("address"),
    guardianName: text("guardian_name"),
    guardianPhone: text("guardian_phone"),
    guardianEmail: text("guardian_email"),
    admissionDate: date("admission_date"),
    status: text("status").notNull().default("active"), // active | inactive | graduated | suspended
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("students_inst_code_uq").on(t.institutionId, t.studentCode),
    uniqueIndex("students_user_uq").on(t.userId),
    index("students_dept_idx").on(t.departmentId),
  ],
);

export const parentStudents = pgTable(
  "parent_students",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    parentUserId: integer("parent_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    relationship: text("relationship").notNull().default("guardian"),
  },
  (t) => [uniqueIndex("parent_student_uq").on(t.parentUserId, t.studentId)],
);

/* ------------------------------------------------------------------ */
/* Academics                                                           */
/* ------------------------------------------------------------------ */

export const courses = pgTable(
  "courses",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    departmentId: integer("department_id").references(() => departments.id, { onDelete: "set null" }),
    sessionId: integer("session_id").references(() => academicSessions.id, { onDelete: "set null" }),
    teacherId: integer("teacher_id").references(() => teachers.id, { onDelete: "set null" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    credits: integer("credits").notNull().default(3),
    capacity: integer("capacity").notNull().default(60),
    scheduleDays: text("schedule_days"), // e.g. "Mon,Wed,Fri"
    startTime: text("start_time"),
    endTime: text("end_time"),
    room: text("room"),
    status: text("status").notNull().default("active"), // draft | active | archived
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("courses_inst_code_uq").on(t.institutionId, t.code),
    index("courses_teacher_idx").on(t.teacherId),
  ],
);

export const subjects = pgTable(
  "subjects",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    courseId: integer("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code"),
    description: text("description"),
    hours: integer("hours").notNull().default(10),
    orderNo: integer("order_no").notNull().default(1),
    progress: text("progress").notNull().default("pending"), // pending | in_progress | completed
  },
  (t) => [index("subjects_course_idx").on(t.courseId)],
);

export const enrolments = pgTable(
  "enrolments",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    courseId: integer("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("enrolled"), // enrolled | completed | dropped
    enrolledAt: timestamp("enrolled_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("enrol_student_course_uq").on(t.studentId, t.courseId), index("enrol_course_idx").on(t.courseId)],
);

export const attendance = pgTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    courseId: integer("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    status: text("status").notNull(), // present | absent | late
    remarks: text("remarks"),
    markedBy: integer("marked_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("attendance_uq").on(t.courseId, t.studentId, t.date),
    index("attendance_student_idx").on(t.studentId, t.date),
  ],
);

export const examinations = pgTable(
  "examinations",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    courseId: integer("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: text("type").notNull().default("midterm"), // quiz | midterm | final | practical
    examDate: date("exam_date").notNull(),
    totalMarks: integer("total_marks").notNull().default(100),
    description: text("description"),
    status: text("status").notNull().default("scheduled"), // scheduled | graded | published
    createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("exams_course_idx").on(t.courseId)],
);

export const results = pgTable(
  "results",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    examId: integer("exam_id").notNull().references(() => examinations.id, { onDelete: "cascade" }),
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    marks: numeric("marks", { precision: 6, scale: 2 }).notNull(),
    grade: text("grade").notNull(),
    remarks: text("remarks"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("results_exam_student_uq").on(t.examId, t.studentId), index("results_student_idx").on(t.studentId)],
);

export const assignments = pgTable(
  "assignments",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    courseId: integer("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    resourceUrl: text("resource_url"),
    dueDate: date("due_date").notNull(),
    maxMarks: integer("max_marks").notNull().default(100),
    createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("assignments_course_idx").on(t.courseId)],
);

export const submissions = pgTable(
  "submissions",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    assignmentId: integer("assignment_id").notNull().references(() => assignments.id, { onDelete: "cascade" }),
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    content: text("content"),
    fileUrl: text("file_url"),
    status: text("status").notNull().default("submitted"), // submitted | late | graded
    marks: numeric("marks", { precision: 6, scale: 2 }),
    feedback: text("feedback"),
    submittedAt: timestamp("submitted_at").notNull().defaultNow(),
    gradedAt: timestamp("graded_at"),
  },
  (t) => [uniqueIndex("submission_uq").on(t.assignmentId, t.studentId)],
);

export const materials = pgTable(
  "materials",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").notNull().references(() => institutions.id, { onDelete: "cascade" }),
    courseId: integer("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    kind: text("kind").notNull().default("document"), // document | video | link | reading
    url: text("url").notNull(),
    description: text("description"),
    uploadedBy: integer("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("materials_course_idx").on(t.courseId)],
);

/* ------------------------------------------------------------------ */
/* Communication / audit                                               */
/* ------------------------------------------------------------------ */

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").references(() => institutions.id, { onDelete: "cascade" }),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull().default("system"), // system | assignment | attendance | exam | announcement
    title: text("title").notNull(),
    message: text("message").notNull(),
    link: text("link"),
    readAt: timestamp("read_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("notif_user_idx").on(t.userId, t.createdAt)],
);

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: serial("id").primaryKey(),
    institutionId: integer("institution_id").references(() => institutions.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity"),
    details: text("details"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("activity_inst_idx").on(t.institutionId, t.createdAt)],
);
