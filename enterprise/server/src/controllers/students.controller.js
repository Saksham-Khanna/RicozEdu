import { Student } from "../models/student.model.js";
import { User } from "../models/user.model.js";
import { ApiError, paging, pageMeta } from "../utils/http.js";
import { logActivity } from "../services/services.js";
import bcrypt from "bcryptjs";

export async function listStudents(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");

  const { page, limit, skip } = paging(req.query);
  const search = req.query.search || "";
  const dept = req.query.departmentId;
  const status = req.query.status;

  const query = { institutionId };
  if (status) query.status = status;
  if (dept) query.departmentId = dept;

  const usersQuery = search ? { institutionId, role: "student", $or: [{ name: new RegExp(search, "i") }, { email: new RegExp(search, "i") }] } : { institutionId, role: "student" };
  const matchedUsers = await User.find(usersQuery).select("_id");
  const userIds = matchedUsers.map((u) => u._id);

  if (search) {
    query.$or = [{ userId: { $in: userIds } }, { studentCode: new RegExp(search, "i") }, { className: new RegExp(search, "i") }, { batch: new RegExp(search, "i") }];
  }

  const total = await Student.countDocuments(query);
  const students = await Student.find(query)
    .populate("userId", "name email phone status")
    .populate("departmentId", "name code")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  return res.json({
    success: true,
    data: students.map((s) => ({
      id: s._id,
      student_code: s.studentCode,
      name: s.userId?.name,
      email: s.userId?.email,
      phone: s.userId?.phone,
      status: s.status,
      gender: s.gender,
      className: s.className,
      section: s.section,
      batch: s.batch,
      semester: s.semester,
      department: s.departmentId?.name,
      department_id: s.departmentId?._id,
      admission_date: s.admissionDate,
    })),
    meta: pageMeta(total, page, limit),
  });
}

export async function createStudent(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");

  const { name, email, password, studentCode, departmentId, className, section, batch, semester, dateOfBirth, gender, address, guardianName, guardianPhone, guardianEmail, admissionDate } = req.body;
  if (!name || !email || !password || !studentCode) {
    throw new ApiError(400, "Name, email, password and student code are required");
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) throw new ApiError(409, "Email already registered");

  const existingCode = await Student.findOne({ institutionId, studentCode: studentCode.trim() });
  if (existingCode) throw new ApiError(409, "Student code already exists in this institution");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    institutionId,
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: "student",
    status: "active",
  });

  const student = await Student.create({
    institutionId,
    userId: user._id,
    studentCode: studentCode.trim(),
    departmentId: departmentId || null,
    className,
    section,
    batch,
    semester,
    dateOfBirth,
    gender,
    address,
    guardianName,
    guardianPhone,
    guardianEmail,
    admissionDate: admissionDate || new Date().toISOString().slice(0, 10),
    status: "active",
  });

  await logActivity(req.user, "Created student", "student", `${student.studentCode} — ${name}`, institutionId);
  return res.json({ success: true, data: { id: student._id } }, 201);
}

export async function getStudent(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const student = await Student.findOne({ _id: id, institutionId }).populate("userId", "name email phone bio status").populate("departmentId", "name code");
  if (!student) throw new ApiError(404, "Student not found");
  return res.json({ success: true, data: student });
}

export async function updateStudent(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const student = await Student.findOne({ _id: id, institutionId });
  if (!student) throw new ApiError(404, "Student not found");

  Object.assign(student, req.body);
  await student.save();

  if (req.body.name || req.body.phone || req.body.status) {
    const user = await User.findById(student.userId);
    if (user) {
      if (req.body.name) user.name = req.body.name;
      if (req.body.phone !== undefined) user.phone = req.body.phone;
      if (req.body.status) user.status = req.body.status === "active" ? "active" : "suspended";
      await user.save();
    }
  }

  await logActivity(req.user, "Updated student", "student", student.studentCode, institutionId);
  return res.json({ success: true, data: student });
}

export async function importStudents(req, res) {
  const institutionId = req.user.institutionId;
  if (!institutionId) throw new ApiError(403, "Institution account required");
  const { students } = req.body;
  if (!Array.isArray(students)) throw new ApiError(400, "Invalid payload");

  let imported = 0;
  const defaultHash = await bcrypt.hash("Password@123", 10);

  for (const row of students) {
    try {
      if (!row.name || !row.email || !row.studentcode) continue;
      const existingUser = await User.findOne({ email: row.email.toLowerCase() });
      if (existingUser) continue;

      const user = await User.create({
        institutionId,
        name: row.name,
        email: row.email.toLowerCase(),
        passwordHash: defaultHash,
        role: "student",
        status: "active",
      });

      await Student.create({
        institutionId,
        userId: user._id,
        studentCode: row.studentcode,
        gender: row.gender || null,
        className: row.classname || row.className || null,
        batch: row.batch || null,
        admissionDate: new Date().toISOString().slice(0, 10),
      });
      imported++;
    } catch {
      // skip invalid rows
    }
  }

  await logActivity(req.user, "Imported students", "student", `${imported} students imported`, institutionId);
  return res.json({ success: true, data: { imported } });
}
