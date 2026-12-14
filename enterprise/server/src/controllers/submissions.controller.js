import { Submission } from "../models/submission.model.js";
import { ApiError } from "../utils/http.js";

export async function gradeSubmission(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const { marks, feedback } = req.body;
  if (marks === undefined) throw new ApiError(400, "Marks are required");

  const sub = await Submission.findOne({ _id: id, institutionId });
  if (!sub) throw new ApiError(404, "Submission not found");

  sub.marks = Number(marks);
  sub.feedback = feedback;
  sub.status = "graded";
  sub.gradedAt = new Date();
  await sub.save();

  return res.json({ success: true, data: sub });
}
