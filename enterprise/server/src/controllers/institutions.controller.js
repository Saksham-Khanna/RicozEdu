import { Institution } from "../models/institution.model.js";
import { User } from "../models/user.model.js";
import { ApiError, paging, pageMeta } from "../utils/http.js";
import { logActivity } from "../services/services.js";
import bcrypt from "bcryptjs";

export async function listInstitutions(req, res) {
  if (req.user.role !== "super_admin") throw new ApiError(403, "Permission denied");
  const { page, limit, skip } = paging(req.query);
  const search = req.query.search || "";
  const plan = req.query.plan;
  const filterType = req.query.filter;

  const query = {};
  if (search) {
    query.$or = [{ name: new RegExp(search, "i") }, { code: new RegExp(search, "i") }, { city: new RegExp(search, "i") }];
  }
  if (plan) {
    query.plan = plan;
  }
  if (filterType === "expiring") {
    const thirtyDays = new Date(Date.now() + 30 * 86400_000);
    query.subscriptionEnds = { $ne: null, $lt: thirtyDays };
  }

  const total = await Institution.countDocuments(query);
  const items = await Institution.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit);

  return res.json({
    success: true,
    data: items.map((i) => ({
      id: i._id,
      name: i.name,
      code: i.code,
      type: i.type,
      email: i.email,
      phone: i.phone,
      city: i.city,
      country: i.country,
      status: i.status,
      plan: i.plan,
      billingCycle: i.billingCycle,
      subscription_ends: i.subscriptionEnds?.toISOString().slice(0, 10),
      created_at: i.createdAt,
      enabledModules: i.enabledModules,
    })),
    meta: pageMeta(total, page, limit),
  });
}

export async function createInstitution(req, res) {
  if (req.user.role !== "super_admin") throw new ApiError(403, "Permission denied");
  const { name, code, type, email, phone, address, city, country, website, plan, billingCycle, subscriptionEnds, enabledModules } = req.body;
  if (!name || !code) throw new ApiError(400, "Name and code are required");

  const existing = await Institution.findOne({ code: code.toUpperCase() });
  if (existing) throw new ApiError(409, "Institution code already exists");

  const inst = await Institution.create({
    name,
    code: code.toUpperCase(),
    type: type || "college",
    email,
    phone,
    address,
    city,
    country,
    website,
    plan: plan || "trial",
    billingCycle: billingCycle || "monthly",
    subscriptionEnds: subscriptionEnds ? new Date(subscriptionEnds) : null,
    enabledModules: enabledModules || { attendance: true, exams: true, assignments: true, materials: true, reports: true },
  });

  await logActivity(req.user, "Created institution", "institution", inst.name, inst._id.toString());
  return res.json({ success: true, data: inst }, 201);
}

export async function getInstitution(req, res) {
  const { id } = req.params;
  if (req.user.role !== "super_admin" && req.user.institutionId !== id) {
    throw new ApiError(403, "Permission denied");
  }
  const inst = await Institution.findById(id);
  if (!inst) throw new ApiError(404, "Institution not found");
  return res.json({ success: true, data: inst });
}

export async function updateInstitution(req, res) {
  const { id } = req.params;
  if (req.user.role !== "super_admin" && req.user.institutionId !== id) {
    throw new ApiError(403, "Permission denied");
  }
  const inst = await Institution.findById(id);
  if (!inst) throw new ApiError(404, "Institution not found");

  Object.assign(inst, req.body);
  if (req.body.code) inst.code = req.body.code.toUpperCase();
  await inst.save();

  await logActivity(req.user, "Updated institution", "institution", inst.name, inst._id.toString());
  return res.json({ success: true, data: inst });
}

export async function listAdmins(req, res) {
  const { id } = req.params;
  if (req.user.role !== "super_admin" && req.user.institutionId !== id) {
    throw new ApiError(403, "Permission denied");
  }
  const admins = await User.find({ institutionId: id, role: "institution_admin" }).select("name email phone status createdAt");
  return res.json({ success: true, data: admins });
}

export async function createAdmin(req, res) {
  const { id } = req.params;
  if (req.user.role !== "super_admin" && req.user.institutionId !== id) {
    throw new ApiError(403, "Permission denied");
  }
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) throw new ApiError(400, "Name, email and password are required");

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ApiError(409, "Email already registered");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    institutionId: id,
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: "institution_admin",
    phone,
  });

  await logActivity(req.user, "Created institution admin", "user", user.email, id);
  return res.json({ success: true, data: { id: user._id, name: user.name, email: user.email } });
}
