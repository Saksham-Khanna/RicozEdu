import { Subject } from "../models/subject.model.js";
import { ApiError } from "../utils/http.js";

export async function updateSubject(req, res) {
  const { id } = req.params;
  const sub = await Subject.findById(id);
  if (!sub) throw new ApiError(404, "Subject not found");

  Object.assign(sub, req.body);
  await sub.save();
  return res.json({ success: true, data: sub });
}
