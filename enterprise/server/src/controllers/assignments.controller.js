import { Assignment } from "../models/assignment.model.js";
import { Submission } from "../models/submission.model.js";
import { ApiError, paging, pageMeta } from "../utils/http.js";
import { logActivity } from "../services/services.js";
import { uploadBufferToGridFS } from "../services/gridfs.service.js";

export async function listAssignments(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");

  const { page, limit, skip } = paging(req.query);
  const search = req.query.search || "";
  const query = { institutionId };
  if (search) query.title = new RegExp(search, "i");

  const total = await Assignment.countDocuments(query);
  const assignments = await Assignment.find(query)
    .populate("courseId", "name code")
    .sort({ dueDate: 1 })
    .skip(skip)
    .limit(limit);

  return res.json({
    success: true,
    data: assignments.map((a) => ({
      id: a._id,
      title: a.title,
      description: a.description,
      due_date: a.dueDate,
      max_marks: a.maxMarks,
      course: a.courseId?.name,
      code: a.courseId?.code,
    })),
    meta: pageMeta(total, page, limit),
  });
}

export async function createAssignment(req, res) {
  const institutionId = req.user.institutionId;
  const { courseId, title, description, resourceUrl, dueDate, maxMarks } = req.body;
  if (!courseId || !title || !dueDate) throw new ApiError(400, "Course, title and due date are required");

  let resUrl = resourceUrl;
  if (req.file) {
    const uploaded = await uploadBufferToGridFS(req.file.buffer, req.file.originalname, req.file.mimetype, {
      institutionId,
      uploadedBy: req.user.id,
      module: "assignments",
      originalName: req.file.originalname,
    });
    resUrl = `/api/storage/files/${uploaded.fileId}`;
  }

  const assignment = await Assignment.create({
    institutionId,
    courseId,
    title,
    description,
    resourceUrl: resUrl,
    dueDate,
    maxMarks: Number(maxMarks) || 100,
    createdBy: req.user.id,
  });

  await logActivity(req.user, "Created assignment", "assignment", title, institutionId);
  return res.json({ success: true, data: { id: assignment._id } }, 201);
}

export async function getAssignment(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const assignment = await Assignment.findOne({ _id: id, institutionId }).populate("courseId", "name code");
  if (!assignment) throw new ApiError(404, "Assignment not found");

  const submissions = await Submission.find({ assignmentId: id }).populate({ path: "studentId", populate: { path: "userId", select: "name email" } });

  return res.json({
    success: true,
    data: {
      ...assignment.toObject(),
      submissions: submissions.map((s) => ({
        id: s._id,
        student_id: s.studentId?._id,
        student_code: s.studentId?.studentCode,
        name: s.studentId?.userId?.name,
        email: s.studentId?.userId?.email,
        content: s.content,
        file_url: s.fileUrl,
        status: s.status,
        marks: s.marks,
        feedback: s.feedback,
        submitted_at: s.submittedAt,
      })),
    },
  });
}

export async function submitAssignment(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const { content, studentId } = req.body;
  let fileUrl = req.body.fileUrl;

  let sId = studentId;
  if (req.user.role === "student") {
    const { Student } = await import("../models/student.model.js");
    const st = await Student.findOne({ userId: req.user.id });
    if (!st) throw new ApiError(403, "Student record not found");
    sId = st._id;
  }
  if (!sId) throw new ApiError(400, "Student ID required");

  const assignment = await Assignment.findOne({ _id: id, institutionId });
  if (!assignment) throw new ApiError(404, "Assignment not found");

  if (req.file) {
    const uploaded = await uploadBufferToGridFS(req.file.buffer, req.file.originalname, req.file.mimetype, {
      institutionId,
      uploadedBy: req.user.id,
      module: "submissions",
      originalName: req.file.originalname,
    });
    fileUrl = `/api/storage/files/${uploaded.fileId}`;
  }

  const isLate = assignment.dueDate < new Date().toISOString().slice(0, 10);

  const sub = await Submission.findOneAndUpdate(
    { assignmentId: id, studentId: sId },
    {
      institutionId,
      assignmentId: id,
      studentId: sId,
      content,
      fileUrl,
      status: isLate ? "late" : "submitted",
      submittedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  return res.json({ success: true, data: sub });
}
