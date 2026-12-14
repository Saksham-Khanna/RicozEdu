import { Course } from "../models/course.model.js";
import { Subject } from "../models/subject.model.js";
import { Enrolment } from "../models/enrolment.model.js";
import { Student } from "../models/student.model.js";
import { Teacher } from "../models/teacher.model.js";
import { ApiError, paging, pageMeta } from "../utils/http.js";
import { logActivity } from "../services/services.js";

export async function listCourses(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");

  const { page, limit, skip } = paging(req.query);
  const search = req.query.search || "";
  const query = { institutionId };
  if (search) {
    query.$or = [{ name: new RegExp(search, "i") }, { code: new RegExp(search, "i") }, { room: new RegExp(search, "i") }, { className: new RegExp(search, "i") }, { program: new RegExp(search, "i") }];
  }

  if (req.user.role === "teacher") {
    const t = await Teacher.findOne({ userId: req.user.id });
    if (t) query.teacherId = t._id;
    else query.teacherId = null;
  }

  const total = await Course.countDocuments(query);
  const courses = await Course.find(query)
    .populate("departmentId", "name code")
    .populate("sessionId", "name")
    .populate({ path: "teacherId", populate: { path: "userId", select: "name" } })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  return res.json({
    success: true,
    data: courses.map((c) => ({
      id: c._id,
      code: c.code,
      name: c.name,
      credits: c.credits,
      capacity: c.capacity,
      schedule_days: c.scheduleDays,
      start_time: c.startTime,
      end_time: c.endTime,
      room: c.room,
      status: c.status,
      className: c.className,
      section: c.section,
      batch: c.batch,
      program: c.program,
      semester: c.semester,
      department: c.departmentId?.name,
      teacher: c.teacherId?.userId?.name,
    })),
    meta: pageMeta(total, page, limit),
  });
}

export async function createCourse(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");

  const { code, name, description, departmentId, sessionId, teacherId, credits, capacity, scheduleDays, startTime, endTime, room, className, section, batch, program, semester } = req.body;
  if (!code || !name) throw new ApiError(400, "Code and name are required");

  const existing = await Course.findOne({ institutionId, code: code.toUpperCase() });
  if (existing) throw new ApiError(409, "Course code already exists");

  const course = await Course.create({
    institutionId,
    code: code.toUpperCase(),
    name,
    description,
    departmentId: departmentId || null,
    sessionId: sessionId || null,
    teacherId: teacherId || null,
    credits: Number(credits) || 3,
    capacity: Number(capacity) || 60,
    scheduleDays,
    startTime,
    endTime,
    room,
    className,
    section,
    batch,
    program,
    semester,
    status: "active",
  });

  await logActivity(req.user, "Created course", "course", `${course.code} — ${name}`, institutionId);
  return res.json({ success: true, data: { id: course._id } }, 201);
}

export async function getCourse(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const course = await Course.findOne({ _id: id, institutionId })
    .populate("departmentId", "name code")
    .populate("sessionId", "name")
    .populate({ path: "teacherId", populate: { path: "userId", select: "name email" } });
  if (!course) throw new ApiError(404, "Course not found");

  const subjects = await Subject.find({ courseId: id }).sort({ orderNo: 1 });
  const enrolments = await Enrolment.find({ courseId: id }).populate({ path: "studentId", populate: { path: "userId", select: "name email" } });

  return res.json({
    success: true,
    data: {
      ...course.toObject(),
      subjects,
      enrolments: enrolments.map((e) => ({
        id: e._id,
        student_id: e.studentId?._id,
        student_code: e.studentId?.studentCode,
        name: e.studentId?.userId?.name,
        email: e.studentId?.userId?.email,
        status: e.status,
      })),
    },
  });
}

export async function updateCourse(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const course = await Course.findOne({ _id: id, institutionId });
  if (!course) throw new ApiError(404, "Course not found");

  Object.assign(course, req.body);
  await course.save();

  await logActivity(req.user, "Updated course", "course", course.code, institutionId);
  return res.json({ success: true, data: course });
}

export async function listCourseSubjects(req, res) {
  const { id } = req.params;
  const subjects = await Subject.find({ courseId: id }).sort({ orderNo: 1 });
  return res.json({ success: true, data: subjects });
}

export async function createCourseSubject(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const { name, code, description, hours, orderNo, progress } = req.body;
  if (!name) throw new ApiError(400, "Subject name is required");

  const sub = await Subject.create({
    institutionId,
    courseId: id,
    name,
    code,
    description,
    hours: Number(hours) || 10,
    orderNo: Number(orderNo) || 1,
    progress: progress || "pending",
  });
  return res.json({ success: true, data: sub }, 201);
}

export async function listCourseEnrolments(req, res) {
  const { id } = req.params;
  const enrols = await Enrolment.find({ courseId: id }).populate({ path: "studentId", populate: { path: "userId", select: "name email" } });
  return res.json({
    success: true,
    data: enrols.map((e) => ({
      id: e._id,
      student_id: e.studentId?._id,
      student_code: e.studentId?.studentCode,
      name: e.studentId?.userId?.name,
      email: e.studentId?.userId?.email,
      status: e.status,
    })),
  });
}

export async function enrolStudent(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const { studentId } = req.body;
  if (!studentId) throw new ApiError(400, "Student ID is required");

  const existing = await Enrolment.findOne({ courseId: id, studentId });
  if (existing) throw new ApiError(409, "Student is already enrolled in this course");

  const enrol = await Enrolment.create({
    institutionId,
    courseId: id,
    studentId,
    status: "enrolled",
  });
  return res.json({ success: true, data: enrol }, 201);
}
