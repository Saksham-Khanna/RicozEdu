import { Attendance } from "../models/attendance.model.js";
import { Enrolment } from "../models/enrolment.model.js";
import { Course } from "../models/course.model.js";
import { Teacher } from "../models/teacher.model.js";
import { ApiError } from "../utils/http.js";
import { logActivity } from "../services/services.js";
import mongoose from "mongoose";

export async function listAttendance(req, res) {
  const institutionId = req.user.institutionId;
  const { courseId, date, studentId } = req.query;
  const query = { institutionId };
  if (courseId) query.courseId = courseId;
  if (date) query.date = date;
  if (studentId) query.studentId = studentId;

  if (req.user.role === "teacher") {
    const teacherDoc = await Teacher.findOne({ userId: req.user.id, institutionId });
    if (!teacherDoc) return res.json({ success: true, data: [] });
    const teacherCourses = await Course.find({ institutionId, teacherId: teacherDoc._id }).select("_id");
    const tCourseIds = teacherCourses.map((c) => c._id);
    if (courseId) {
      if (!tCourseIds.some((id) => id.toString() === courseId)) {
        throw new ApiError(403, "You do not have access to this course's attendance");
      }
    } else {
      query.courseId = { $in: tCourseIds };
    }
  }

  const records = await Attendance.find(query)
    .populate("courseId", "name code")
    .populate({ path: "studentId", populate: { path: "userId", select: "name" } })
    .sort({ date: -1 })
    .limit(100);

  return res.json({
    success: true,
    data: records.map((a) => ({
      id: a._id,
      date: a.date,
      status: a.status,
      remarks: a.remarks,
      course: a.courseId?.name,
      code: a.courseId?.code,
      student_name: a.studentId?.userId?.name,
      student_code: a.studentId?.studentCode,
    })),
  });
}

export async function markAttendance(req, res) {
  const institutionId = req.user.institutionId;
  const { courseId, date, records } = req.body;
  if (!courseId || !date || !Array.isArray(records)) {
    throw new ApiError(400, "Course, date and records are required");
  }

  const course = await Course.findOne({ _id: courseId, institutionId });
  if (!course) throw new ApiError(404, "Course not found");

  if (req.user.role === "teacher") {
    const teacherDoc = await Teacher.findOne({ userId: req.user.id, institutionId });
    if (!teacherDoc || !course.teacherId || !course.teacherId.equals(teacherDoc._id)) {
      throw new ApiError(403, "This course is not assigned to you");
    }
  } else if (req.user.role !== "institution_admin" && req.user.role !== "super_admin") {
    throw new ApiError(403, "Permission denied");
  }

  for (const r of records) {
    if (!r.studentId || !r.status) continue;
    await Attendance.findOneAndUpdate(
      { courseId, studentId: r.studentId, date },
      {
        institutionId,
        courseId,
        studentId: r.studentId,
        date,
        status: r.status,
        remarks: r.remarks || null,
        markedBy: req.user.id,
      },
      { upsert: true, new: true }
    );
  }

  await logActivity(req.user, "Marked attendance", "attendance", `Course ${course.code} on ${date}`, institutionId);
  return res.json({ success: true, data: { ok: true } });
}

export async function attendanceSummary(req, res) {
  const institutionId = req.user.institutionId;
  const summary = await Attendance.aggregate([
    { $match: { institutionId: new mongoose.Types.ObjectId(institutionId) } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  return res.json({ success: true, data: summary });
}
