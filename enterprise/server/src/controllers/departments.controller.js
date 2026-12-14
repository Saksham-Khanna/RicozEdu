import { Department } from "../models/department.model.js";
import { ApiError } from "../utils/http.js";
import { logActivity } from "../services/services.js";

export async function listDepartments(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");
  const depts = await Department.find({ institutionId }).sort({ name: 1 });
  return res.json({
    success: true,
    data: depts.map((d) => ({
      id: d._id,
      name: d.name,
      code: d.code,
      head_name: d.headName,
      description: d.description,
    })),
  });
}

export async function createDepartment(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");
  const { name, code, headName, description } = req.body;
  if (!name || !code) throw new ApiError(400, "Name and code are required");

  const existing = await Department.findOne({ institutionId, code: code.toUpperCase() });
  if (existing) throw new ApiError(409, "Department code already exists");

  const dept = await Department.create({
    institutionId,
    name,
    code: code.toUpperCase(),
    headName,
    description,
  });

  await logActivity(req.user, "Created department", "department", dept.name, institutionId);
  return res.json({ success: true, data: { id: dept._id } }, 201);
}

export async function updateDepartment(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const dept = await Department.findOne({ _id: id, institutionId });
  if (!dept) throw new ApiError(404, "Department not found");

  Object.assign(dept, req.body);
  await dept.save();

  await logActivity(req.user, "Updated department", "department", dept.name, institutionId);
  return res.json({ success: true, data: dept });
}

export async function deleteDepartment(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const dept = await Department.findOneAndDelete({ _id: id, institutionId });
  if (!dept) throw new ApiError(404, "Department not found");

  await logActivity(req.user, "Deleted department", "department", dept.name, institutionId);
  return res.json({ success: true, data: { ok: true } });
}
