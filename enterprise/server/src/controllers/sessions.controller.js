import { AcademicSession } from "../models/academicSession.model.js";
import { ApiError } from "../utils/http.js";

export async function listSessions(req, res) {
  const institutionId = req.user.institutionId;
  const sessions = await AcademicSession.find({ institutionId }).sort({ startDate: -1 });
  return res.json({ success: true, data: sessions });
}

export async function createSession(req, res) {
  const institutionId = req.user.institutionId;
  const { name, startDate, endDate, isCurrent } = req.body;
  if (!name || !startDate || !endDate) throw new ApiError(400, "Name and dates are required");

  if (isCurrent) {
    await AcademicSession.updateMany({ institutionId }, { isCurrent: false });
  }

  const session = await AcademicSession.create({
    institutionId,
    name,
    startDate,
    endDate,
    isCurrent: Boolean(isCurrent),
  });
  return res.json({ success: true, data: session }, 201);
}
