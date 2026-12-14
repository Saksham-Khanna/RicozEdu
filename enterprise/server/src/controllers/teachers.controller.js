import { Teacher } from "../models/teacher.model.js";
import { User } from "../models/user.model.js";
import { ApiError, paging, pageMeta } from "../utils/http.js";
import { logActivity } from "../services/services.js";
import bcrypt from "bcryptjs";

export async function listTeachers(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");

  const { page, limit, skip } = paging(req.query);
  const search = req.query.search || "";
  const dept = req.query.departmentId;

  const query = { institutionId };
  if (dept) query.departmentId = dept;

  const usersQuery = search ? { institutionId, role: "teacher", $or: [{ name: new RegExp(search, "i") }, { email: new RegExp(search, "i") }] } : { institutionId, role: "teacher" };
  const matchedUsers = await User.find(usersQuery).select("_id");
  const userIds = matchedUsers.map((u) => u._id);

  if (search) {
    query.$or = [{ userId: { $in: userIds } }, { employeeCode: new RegExp(search, "i") }, { specialization: new RegExp(search, "i") }];
  }

  const total = await Teacher.countDocuments(query);
  const teachers = await Teacher.find(query)
    .populate("userId", "name email phone status")
    .populate("departmentId", "name code")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  return res.json({
    success: true,
    data: teachers.map((t) => ({
      id: t._id,
      employee_code: t.employeeCode,
      name: t.userId?.name,
      email: t.userId?.email,
      phone: t.userId?.phone,
      employment_status: t.employmentStatus,
      qualification: t.qualification,
      specialization: t.specialization,
      experience_years: t.experienceYears,
      department: t.departmentId?.name,
      department_id: t.departmentId?._id,
    })),
    meta: pageMeta(total, page, limit),
  });
}

export async function createTeacher(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");

  const { name, email, password, employeeCode, departmentId, qualification, specialization, experienceYears, employmentStatus, joinDate } = req.body;
  if (!name || !email || !password || !employeeCode) {
    throw new ApiError(400, "Name, email, password and employee code are required");
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) throw new ApiError(409, "Email already registered");

  const existingCode = await Teacher.findOne({ institutionId, employeeCode: employeeCode.trim() });
  if (existingCode) throw new ApiError(409, "Employee code already exists");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    institutionId,
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: "teacher",
    status: "active",
  });

  const teacher = await Teacher.create({
    institutionId,
    userId: user._id,
    employeeCode: employeeCode.trim(),
    departmentId: departmentId || null,
    qualification,
    specialization,
    experienceYears: Number(experienceYears) || 0,
    employmentStatus: employmentStatus || "active",
    joinDate: joinDate || new Date().toISOString().slice(0, 10),
  });

  await logActivity(req.user, "Created teacher", "teacher", `${teacher.employeeCode} — ${name}`, institutionId);
  return res.json({ success: true, data: { id: teacher._id } }, 201);
}

export async function getTeacher(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const teacher = await Teacher.findOne({ _id: id, institutionId }).populate("userId", "name email phone bio status").populate("departmentId", "name code");
  if (!teacher) throw new ApiError(404, "Teacher not found");
  return res.json({ success: true, data: teacher });
}

export async function updateTeacher(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const teacher = await Teacher.findOne({ _id: id, institutionId });
  if (!teacher) throw new ApiError(404, "Teacher not found");

  Object.assign(teacher, req.body);
  await teacher.save();

  await logActivity(req.user, "Updated teacher", "teacher", teacher.employeeCode, institutionId);
  return res.json({ success: true, data: teacher });
}
