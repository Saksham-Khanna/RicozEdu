import { Examination } from "../models/examination.model.js";
import { Result } from "../models/result.model.js";
import { Enrolment } from "../models/enrolment.model.js";
import { ApiError, paging, pageMeta } from "../utils/http.js";
import { logActivity } from "../services/services.js";

export async function listExams(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");

  const { page, limit, skip } = paging(req.query);
  const search = req.query.search || "";
  const query = { institutionId };
  if (search) query.title = new RegExp(search, "i");

  const total = await Examination.countDocuments(query);
  const exams = await Examination.find(query)
    .populate("courseId", "name code")
    .sort({ examDate: -1 })
    .skip(skip)
    .limit(limit);

  return res.json({
    success: true,
    data: exams.map((e) => ({
      id: e._id,
      title: e.title,
      type: e.type,
      exam_date: e.examDate,
      total_marks: e.totalMarks,
      status: e.status,
      course: e.courseId?.name,
      code: e.courseId?.code,
    })),
    meta: pageMeta(total, page, limit),
  });
}

export async function createExam(req, res) {
  const institutionId = req.user.institutionId;
  const { courseId, title, type, examDate, totalMarks, description } = req.body;
  if (!courseId || !title || !examDate) throw new ApiError(400, "Course, title and exam date are required");

  const exam = await Examination.create({
    institutionId,
    courseId,
    title,
    type: type || "midterm",
    examDate,
    totalMarks: Number(totalMarks) || 100,
    description,
    status: "scheduled",
    createdBy: req.user.id,
  });

  await logActivity(req.user, "Created examination", "exam", title, institutionId);
  return res.json({ success: true, data: { id: exam._id } }, 201);
}

export async function getExam(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const exam = await Examination.findOne({ _id: id, institutionId }).populate("courseId", "name code");
  if (!exam) throw new ApiError(404, "Examination not found");

  const results = await Result.find({ examId: id }).populate({ path: "studentId", populate: { path: "userId", select: "name" } });

  return res.json({
    success: true,
    data: {
      ...exam.toObject(),
      results: results.map((r) => ({
        id: r._id,
        student_id: r.studentId?._id,
        student_code: r.studentId?.studentCode,
        name: r.studentId?.userId?.name,
        marks: r.marks,
        grade: r.grade,
        remarks: r.remarks,
      })),
    },
  });
}

export async function updateExamResults(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const { results } = req.body;
  if (!Array.isArray(results)) throw new ApiError(400, "Invalid results payload");

  const exam = await Examination.findOne({ _id: id, institutionId });
  if (!exam) throw new ApiError(404, "Examination not found");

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

  for (const r of results) {
    if (r.studentId === undefined || r.marks === undefined) continue;
    const marks = Number(r.marks);
    const grade = gradeFor(marks, exam.totalMarks);
    await Result.findOneAndUpdate(
      { examId: id, studentId: r.studentId },
      { institutionId, examId: id, studentId: r.studentId, marks, grade, remarks: r.remarks || null },
      { upsert: true, new: true }
    );
  }

  exam.status = "graded";
  await exam.save();

  await logActivity(req.user, "Graded examination", "exam", exam.title, institutionId);
  return res.json({ success: true, data: { ok: true } });
}

export async function publishExam(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const exam = await Examination.findOne({ _id: id, institutionId });
  if (!exam) throw new ApiError(404, "Examination not found");

  exam.status = "published";
  await exam.save();

  await logActivity(req.user, "Published examination results", "exam", exam.title, institutionId);
  return res.json({ success: true, data: { ok: true } });
}
