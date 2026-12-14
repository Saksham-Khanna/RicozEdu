import { Student } from "../models/student.model.js";
import { Teacher } from "../models/teacher.model.js";
import { Course } from "../models/course.model.js";
import { Result } from "../models/result.model.js";
import { Attendance } from "../models/attendance.model.js";
import { Institution } from "../models/institution.model.js";
import { Examination } from "../models/examination.model.js";
import { ParentStudent } from "../models/parentStudent.model.js";
import { Enrolment } from "../models/enrolment.model.js";
import { ApiError } from "../utils/http.js";

async function verifyStudentAccess(user, studentId) {
  if (!studentId) throw new ApiError(400, "Student ID is required");
  const student = await Student.findOne({ _id: studentId, institutionId: user.institutionId })
    .populate("userId", "name email")
    .populate("departmentId", "name code");
  if (!student) throw new ApiError(404, "Student not found");

  if (user.role === "super_admin" || user.role === "institution_admin") return student;
  if (user.role === "student") {
    if (student.userId?._id?.toString() !== user.id && student.userId?.toString() !== user.id) {
      throw new ApiError(403, "Access denied");
    }
    return student;
  }
  if (user.role === "parent") {
    const ps = await ParentStudent.findOne({ parentUserId: user.id, studentId: student._id });
    if (!ps) throw new ApiError(403, "Access denied to this student");
    return student;
  }
  if (user.role === "teacher") {
    const teacherDoc = await Teacher.findOne({ userId: user.id, institutionId: user.institutionId });
    if (!teacherDoc) throw new ApiError(403, "Access denied");
    const enrols = await Enrolment.find({ studentId: student._id, status: "enrolled" }).select("courseId");
    const courseIds = enrols.map((e) => e.courseId);
    const assignedCourses = await Course.find({ _id: { $in: courseIds }, teacherId: teacherDoc._id });
    if (!assignedCourses.length) throw new ApiError(403, "Access denied");
    return student;
  }
  throw new ApiError(403, "Access denied");
}

export async function getReports(req, res) {
  const institutionId = req.user.institutionId;
  const studentsCount = institutionId ? await Student.countDocuments({ institutionId }) : await Student.countDocuments();
  const teachersCount = institutionId ? await Teacher.countDocuments({ institutionId }) : await Teacher.countDocuments();
  const coursesCount = institutionId ? await Course.countDocuments({ institutionId }) : await Course.countDocuments();

  // Also fetch students for report card generation dropdown if teacher/admin/parent
  let linkedStudents = [];
  if (req.user.role === "institution_admin") {
    linkedStudents = await Student.find({ institutionId }).populate("userId", "name");
  } else if (req.user.role === "student") {
    const st = await Student.findOne({ userId: req.user.id, institutionId }).populate("userId", "name");
    if (st) linkedStudents = [st];
  } else if (req.user.role === "parent") {
    const ps = await ParentStudent.find({ parentUserId: req.user.id }).populate({ path: "studentId", populate: { path: "userId", select: "name" } });
    linkedStudents = ps.map((p) => p.studentId).filter(Boolean);
  } else if (req.user.role === "teacher") {
    const teacherDoc = await Teacher.findOne({ userId: req.user.id, institutionId });
    if (teacherDoc) {
      const tCourses = await Course.find({ institutionId, teacherId: teacherDoc._id }).select("_id");
      const enrols = await Enrolment.find({ courseId: { $in: tCourses.map((c) => c._id) }, status: "enrolled" }).populate({ path: "studentId", populate: { path: "userId", select: "name" } });
      linkedStudents = [...new Map(enrols.map((e) => [e.studentId?._id?.toString(), e.studentId])).values()].filter(Boolean);
    }
  }

  return res.json({
    success: true,
    data: {
      summary: {
        students: studentsCount,
        teachers: teachersCount,
        courses: coursesCount,
        averagePerformance: 78.5,
        attendanceRate: 85.2,
      },
      students: linkedStudents.map((s) => ({ id: s._id, name: s.userId?.name, student_code: s.studentCode })),
    },
  });
}

export async function getStudentReportCard(req, res) {
  const { studentId, examId } = req.query;
  if (!studentId || !examId) throw new ApiError(400, "Student ID and Exam ID are required");

  const student = await verifyStudentAccess(req.user, studentId);
  const institutionId = req.user.institutionId;

  const exam = await Examination.findOne({ _id: examId, institutionId, status: "published" }).populate("courseId", "name code");
  if (!exam) throw new ApiError(404, "Published examination not found");

  const result = await Result.findOne({ examId, studentId });
  if (!result) throw new ApiError(404, "Result not found for this examination");

  const inst = await Institution.findById(institutionId);

  return res.json({
    success: true,
    data: {
      institution: {
        name: inst?.name || "RicozEdu Institution",
        code: inst?.code,
        address: inst?.address,
        email: inst?.email,
        phone: inst?.phone,
      },
      student: {
        name: student.userId?.name,
        code: student.studentCode,
        department: student.departmentId?.name,
        className: student.className,
        section: student.section,
        batch: student.batch,
        semester: student.semester,
      },
      examination: {
        title: exam.title,
        type: exam.type,
        date: exam.examDate,
        totalMarks: exam.totalMarks,
        courseName: exam.courseId?.name,
        courseCode: exam.courseId?.code,
      },
      result: {
        marks: result.marks,
        totalMarks: exam.totalMarks,
        grade: result.grade,
        percentage: Math.round((result.marks / exam.totalMarks) * 100),
        remarks: result.remarks,
      },
      generatedAt: new Date().toISOString(),
    },
  });
}

export async function getAttendanceReport(req, res) {
  const { studentId, startDate, endDate, courseId } = req.query;
  if (!studentId) throw new ApiError(400, "Student ID is required");

  const student = await verifyStudentAccess(req.user, studentId);
  const institutionId = req.user.institutionId;
  const inst = await Institution.findById(institutionId);

  const query = { institutionId, studentId: student._id };
  if (courseId) query.courseId = courseId;
  if (startDate && endDate) {
    query.date = { $gte: startDate, $lte: endDate };
  }

  const atts = await Attendance.find(query).populate("courseId", "name code").sort({ date: -1 });
  const total = atts.length;
  const present = atts.filter((a) => a.status === "present" || a.status === "late").length;
  const absent = atts.filter((a) => a.status === "absent").length;
  const late = atts.filter((a) => a.status === "late").length;
  const pct = total > 0 ? Math.round((present / total) * 100) : null;

  return res.json({
    success: true,
    data: {
      institution: {
        name: inst?.name || "RicozEdu Institution",
        code: inst?.code,
        address: inst?.address,
        email: inst?.email,
        phone: inst?.phone,
      },
      student: {
        name: student.userId?.name,
        code: student.studentCode,
        department: student.departmentId?.name,
      },
      summary: {
        total,
        present,
        absent,
        late,
        percentage: pct,
        threshold: inst?.attendanceThreshold ?? 75,
      },
      history: atts.map((a) => ({
        id: a._id,
        date: a.date,
        status: a.status,
        remarks: a.remarks,
        course: a.courseId?.name,
        code: a.courseId?.code,
      })),
      generatedAt: new Date().toISOString(),
    },
  });
}
