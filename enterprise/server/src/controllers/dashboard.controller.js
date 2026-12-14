import { Institution } from "../models/institution.model.js";
import { Student } from "../models/student.model.js";
import { Teacher } from "../models/teacher.model.js";
import { Course } from "../models/course.model.js";
import { Department } from "../models/department.model.js";
import { Examination } from "../models/examination.model.js";
import { ActivityLog } from "../models/activityLog.model.js";
import { Attendance } from "../models/attendance.model.js";
import { Enrolment } from "../models/enrolment.model.js";
import { Subject } from "../models/subject.model.js";
import { Assignment } from "../models/assignment.model.js";
import { Submission } from "../models/submission.model.js";
import { Result } from "../models/result.model.js";
import { ParentStudent } from "../models/parentStudent.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/http.js";
import { notifyUsers, logActivity } from "../services/services.js";
import mongoose from "mongoose";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

async function getAttendanceSeries(filterQuery) {
  const series = [];
  for (let d = 13; d >= 0; d--) {
    const dateObj = new Date(Date.now() - d * 86400_000);
    const dateStr = dateObj.toISOString().slice(0, 10);
    const label = dateObj.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });

    const dayQuery = { ...filterQuery, date: dateStr };
    const present = await Attendance.countDocuments({ ...dayQuery, status: "present" });
    const late = await Attendance.countDocuments({ ...dayQuery, status: "late" });
    const absent = await Attendance.countDocuments({ ...dayQuery, status: "absent" });
    series.push({ label, present, late, absent });
  }
  return series;
}

export async function getDashboard(req, res) {
  const { role, id: userId, institutionId } = req.user;

  if (role === "super_admin") {
    const instCount = await Institution.countDocuments();
    const activeInst = await Institution.countDocuments({ status: "active" });
    const suspendedInst = await Institution.countDocuments({ status: "suspended" });
    const studentCount = await Student.countDocuments();
    const teacherCount = await Teacher.countDocuments();
    const courseCount = await Course.countDocuments();

    const plans = await Institution.aggregate([
      { $group: { _id: "$plan", value: { $sum: 1 } } },
      { $project: { _id: 0, name: "$_id", value: 1 } },
      { $sort: { name: 1 } },
    ]);

    const growth = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      const label = start.toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
      const institutions = await Institution.countDocuments({ createdAt: { $gte: start, $lt: end } });
      const students = await Student.countDocuments({ createdAt: { $gte: start, $lt: end } });
      const teachers = await Teacher.countDocuments({ createdAt: { $gte: start, $lt: end } });
      growth.push({ label, institutions, students, teachers });
    }

    const thirtyDays = new Date(Date.now() + 30 * 86400_000);
    const expiring = await Institution.find({ subscriptionEnds: { $ne: null, $lt: thirtyDays } })
      .select("name plan subscriptionEnds")
      .sort({ subscriptionEnds: 1 })
      .limit(6);

    const activity = await ActivityLog.find()
      .populate("userId", "name")
      .populate("institutionId", "name")
      .sort({ createdAt: -1 })
      .limit(10);

    const activityFormatted = activity.map((l) => ({
      id: l._id,
      action: l.action,
      entity: l.entity,
      details: l.details,
      created_at: l.createdAt,
      user_name: l.userId?.name || "System",
      institution: l.institutionId?.name || null,
    }));

    return res.json({
      success: true,
      data: {
        role,
        totals: {
          institutions: instCount,
          active_institutions: activeInst,
          suspended_institutions: suspendedInst,
          students: studentCount,
          teachers: teacherCount,
          courses: courseCount,
        },
        growth,
        plans,
        expiring: expiring.map((i) => ({ id: i._id, name: i.name, plan: i.plan, ends: i.subscriptionEnds?.toISOString().slice(0, 10) })),
        activity: activityFormatted,
      },
    });
  }

  if (!institutionId) {
    return res.status(403).json({ success: false, error: { message: "Institution account required" } });
  }

  if (role === "institution_admin") {
    const studentsTotal = await Student.countDocuments({ institutionId });
    const activeStudents = await Student.countDocuments({ institutionId, status: "active" });
    const teachersTotal = await Teacher.countDocuments({ institutionId });
    const activeTeachers = await Teacher.countDocuments({ institutionId, employmentStatus: "active" });
    const activeCourses = await Course.countDocuments({ institutionId, status: "active" });
    const departmentsTotal = await Department.countDocuments({ institutionId });
    const todayStr = new Date().toISOString().slice(0, 10);
    const upcomingExamsCount = await Examination.countDocuments({ institutionId, examDate: { $gte: todayStr } });

    const inst = await Institution.findById(institutionId);
    const threshold = inst?.attendanceThreshold ?? 75;
    const allStudents = await Student.find({ institutionId, status: "active" });
    let atRiskCount = 0;
    for (const s of allStudents) {
      const atts = await Attendance.find({ institutionId, studentId: s._id });
      if (atts.length > 0) {
        const present = atts.filter((a) => a.status === "present" || a.status === "late").length;
        const pct = Math.round((present / atts.length) * 100);
        if (pct < threshold) atRiskCount++;
      }
    }

    const attendanceSeries = await getAttendanceSeries({ institutionId: new mongoose.Types.ObjectId(institutionId) });

    const upcomingExams = await Examination.find({ institutionId, examDate: { $gte: todayStr } })
      .populate("courseId", "name code")
      .sort({ examDate: 1 })
      .limit(5);

    const activity = await ActivityLog.find({ institutionId })
      .populate("userId", "name")
      .sort({ createdAt: -1 })
      .limit(8);

    const byDeptRaw = await Student.aggregate([
      { $match: { institutionId: new mongoose.Types.ObjectId(institutionId) } },
      { $group: { _id: "$departmentId", value: { $sum: 1 } } },
      { $sort: { value: -1 } },
      { $limit: 8 },
    ]);
    const deptIds = byDeptRaw.map((d) => d._id).filter(Boolean);
    const depts = await Department.find({ _id: { $in: deptIds } });
    const byDept = byDeptRaw.map((d) => {
      const deptObj = depts.find((dt) => dt._id.equals(d._id));
      return { name: deptObj ? deptObj.name : "Unassigned", value: d.value };
    });

    return res.json({
      success: true,
      data: {
        role,
        totals: {
          students: studentsTotal,
          active_students: activeStudents,
          teachers: teachersTotal,
          active_teachers: activeTeachers,
          active_courses: activeCourses,
          departments: departmentsTotal,
          upcoming_exams: upcomingExamsCount,
        },
        attendance: attendanceSeries,
        upcomingExams: upcomingExams.map((e) => ({
          id: e._id,
          title: e.title,
          type: e.type,
          exam_date: e.examDate,
          course: e.courseId?.name,
          code: e.courseId?.code,
        })),
        activity: activity.map((l) => ({
          id: l._id,
          action: l.action,
          entity: l.entity,
          details: l.details,
          created_at: l.createdAt,
          user_name: l.userId?.name || "System",
        })),
        byDept,
        atRisk: atRiskCount,
      },
    });
  }

  if (role === "teacher") {
    const teacherDoc = await Teacher.findOne({ userId, institutionId });
    if (!teacherDoc) return res.json({ success: true, data: { role, empty: true } });

    const courses = await Course.find({ institutionId, teacherId: teacherDoc._id, status: { $ne: "archived" } }).sort({ name: 1 });
    const courseIds = courses.map((c) => c._id);
    const enrols = await Enrolment.countDocuments({ courseId: { $in: courseIds }, status: "enrolled" });
    const subs = await Submission.countDocuments({ status: { $ne: "graded" } }).populate({
      path: "assignmentId",
      match: { courseId: { $in: courseIds } },
    });

    const coursesWithProgress = await Promise.all(
      courses.map(async (c) => {
        const subsList = await Subject.find({ courseId: c._id });
        const total = subsList.length;
        const completed = subsList.filter((s) => s.progress === "completed").length;
        const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
        const studentCount = await Enrolment.countDocuments({ courseId: c._id, status: "enrolled" });
        return {
          id: c._id,
          code: c.code,
          name: c.name,
          schedule_days: c.scheduleDays,
          start_time: c.startTime,
          end_time: c.endTime,
          room: c.room,
          students: studentCount,
          progress,
        };
      })
    );

    const attendanceSeries = await getAttendanceSeries({ institutionId: new mongoose.Types.ObjectId(institutionId), courseId: { $in: courseIds } });

    const today = DAYS[new Date().getDay()];
    const todayClasses = coursesWithProgress.filter((c) => c.schedule_days?.includes(today));

    const upcomingExams = await Examination.find({
      institutionId,
      courseId: { $in: courseIds },
      examDate: { $gte: new Date().toISOString().slice(0, 10) },
    })
      .populate("courseId", "name code")
      .sort({ examDate: 1 })
      .limit(5);

    return res.json({
      success: true,
      data: {
        role,
        totals: { students: enrols, to_grade: subs },
        courses: coursesWithProgress,
        todayClasses: todayClasses.map((c) => ({ id: c.id, code: c.code, name: c.name })),
        today,
        attendance: attendanceSeries,
        pending: [],
        upcomingExams: upcomingExams.map((e) => ({
          id: e._id,
          title: e.title,
          type: e.type,
          exam_date: e.examDate,
          course: e.courseId?.name,
          code: e.courseId?.code,
        })),
      },
    });
  }

  if (role === "student") {
    const studentDoc = await Student.findOne({ userId, institutionId });
    if (!studentDoc) return res.json({ success: true, data: { role, empty: true } });

    const enrols = await Enrolment.find({ studentId: studentDoc._id, status: "enrolled" }).populate("courseId");
    const courses = enrols.map((e) => e.courseId).filter(Boolean);
    const courseIds = courses.map((c) => c._id);

    const atts = await Attendance.find({ studentId: studentDoc._id });
    const totalAtt = atts.length;
    const presentAtt = atts.filter((a) => a.status === "present" || a.status === "late").length;
    const attendancePct = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 100;

    const threeDaysAgoStr = new Date(Date.now() - 3 * 86400_000).toISOString().slice(0, 10);
    const assignmentsRaw = await Assignment.find({
      institutionId,
      courseId: { $in: courseIds },
      dueDate: { $gte: threeDaysAgoStr },
    })
      .populate("courseId", "code name")
      .sort({ dueDate: 1 })
      .limit(8);

    const allSubmissions = await Submission.find({
      studentId: studentDoc._id,
      assignmentId: { $in: assignmentsRaw.map((a) => a._id) },
    });

    const assignmentsFormatted = assignmentsRaw.map((a) => {
      const sub = allSubmissions.find((s) => s.assignmentId.equals(a._id));
      return {
        id: a._id,
        title: a.title,
        code: a.courseId?.code,
        due_date: a.dueDate,
        max_marks: a.maxMarks,
        status: sub ? sub.status : null,
      };
    });

    const results = await Result.find({ studentId: studentDoc._id })
      .populate({ path: "examId", match: { status: "published" }, populate: { path: "courseId", select: "code" } })
      .sort({ createdAt: -1 })
      .limit(6);

    const resultsFormatted = results
      .filter((r) => r.examId)
      .map((r) => ({
        id: r._id,
        title: r.examId.title,
        code: r.examId.courseId?.code,
        marks: r.marks,
        total_marks: r.examId.totalMarks,
        grade: r.grade,
        exam_date: r.examId.examDate,
      }));

    return res.json({
      success: true,
      data: {
        role,
        courses: courses.map((c) => ({ id: c._id, code: c.code, name: c.name, progress: 60, attendance: attendancePct })),
        attendance: { pct: attendancePct, total: totalAtt },
        assignments: assignmentsFormatted,
        results: resultsFormatted,
        upcomingExams: [],
        progress: 60,
      },
    });
  }

  // parent
  const parentStudents = await ParentStudent.find({ parentUserId: userId }).populate({ path: "studentId", populate: { path: "userId", select: "name" } });
  const studentIds = parentStudents.map((ps) => ps.studentId?._id).filter(Boolean);

  const children = [];
  for (const ps of parentStudents) {
    const s = ps.studentId;
    if (!s) continue;
    const coursesCount = await Enrolment.countDocuments({ studentId: s._id, status: "enrolled" });
    const atts = await Attendance.find({ studentId: s._id });
    const totalAtt = atts.length;
    const presentAtt = atts.filter((a) => a.status === "present" || a.status === "late").length;
    const attendancePct = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : null;

    const results = await Result.find({ studentId: s._id }).populate({
      path: "examId",
      match: { status: "published" },
    });
    const publishedResults = results.filter((r) => r.examId);
    let avgScore = null;
    if (publishedResults.length > 0) {
      const totalPct = publishedResults.reduce((acc, r) => {
        const totalMarks = r.examId.totalMarks || 100;
        return acc + (r.marks / totalMarks) * 100;
      }, 0);
      avgScore = Math.round(totalPct / publishedResults.length);
    }

    children.push({
      id: s._id,
      student_code: s.studentCode,
      name: s.userId?.name,
      status: s.status,
      courses: coursesCount,
      attendance: attendancePct,
      average: avgScore,
    });
  }

  const performance = await Result.find({ studentId: { $in: studentIds } })
    .populate({
      path: "examId",
      match: { status: "published" },
      populate: { path: "courseId", select: "code name" },
    })
    .sort({ createdAt: -1 })
    .limit(8);

  const performanceFormatted = [];
  for (const r of performance) {
    if (!r.examId) continue;
    const st = parentStudents.find((ps) => ps.studentId && ps.studentId._id.equals(r.studentId));
    const studentName = st?.studentId?.userId?.name || "Student";
    const totalMarks = r.examId.totalMarks || 100;
    const pct = Math.round((r.marks / totalMarks) * 100);
    performanceFormatted.push({
      student: studentName,
      title: r.examId.title,
      code: r.examId.courseId?.code,
      pct,
      grade: r.grade,
    });
  }

  const recentAtt = await Attendance.find({ studentId: { $in: studentIds } })
    .populate("courseId", "code name")
    .sort({ date: -1, _id: -1 })
    .limit(8);

  const recentFormatted = recentAtt.map((a) => {
    const st = parentStudents.find((ps) => ps.studentId && ps.studentId._id.equals(a.studentId));
    return {
      student: st?.studentId?.userId?.name || "Student",
      code: a.courseId?.code,
      status: a.status,
      date: a.date,
    };
  });

  return res.json({
    success: true,
    data: {
      role,
      children,
      performance: performanceFormatted,
      recent: recentFormatted,
    },
  });
}

export async function getAtRiskStudents(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId || req.user.role !== "institution_admin") {
    throw new ApiError(403, "Permission denied");
  }

  const inst = await Institution.findById(institutionId);
  const threshold = inst?.attendanceThreshold ?? 75;
  const students = await Student.find({ institutionId, status: "active" })
    .populate("userId", "name email")
    .populate("departmentId", "name code");

  const atRiskList = [];
  for (const s of students) {
    const atts = await Attendance.find({ institutionId, studentId: s._id });
    const total = atts.length;
    if (total > 0) {
      const present = atts.filter((a) => a.status === "present" || a.status === "late").length;
      const pct = Math.round((present / total) * 100);
      if (pct < threshold) {
        atRiskList.push({
          id: s._id,
          name: s.userId?.name,
          email: s.userId?.email,
          student_code: s.studentCode,
          department: s.departmentId?.name,
          attendance_pct: pct,
          total_sessions: total,
        });
      }
    }
  }

  return res.json({ success: true, data: atRiskList });
}

export async function sendAttendanceWarning(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId || req.user.role !== "institution_admin") {
    throw new ApiError(403, "Permission denied");
  }

  const { studentId } = req.body;
  if (!studentId) throw new ApiError(400, "Student ID is required");

  const student = await Student.findOne({ _id: studentId, institutionId });
  if (!student) throw new ApiError(404, "Student not found");

  await notifyUsers(institutionId, [student.userId], {
    type: "attendance",
    title: "Attendance Warning Notice",
    message: "Your attendance is below the required institution threshold. Please contact your instructor.",
    link: "/attendance",
  });

  await logActivity(req.user, "Sent attendance warning", "student", student.studentCode, institutionId);

  return res.json({ success: true, data: { ok: true } });
}
