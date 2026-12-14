import { Material } from "../models/material.model.js";
import { ApiError, paging, pageMeta } from "../utils/http.js";
import { logActivity } from "../services/services.js";
import { uploadBufferToGridFS, deleteFileFromGridFS } from "../services/gridfs.service.js";

export async function listMaterials(req, res) {
  const institutionId = req.user.institutionId;
  const { page, limit, skip } = paging(req.query);
  const search = req.query.search || "";
  const query = { institutionId };
  if (search) query.title = new RegExp(search, "i");

  const total = await Material.countDocuments(query);
  const materials = await Material.find(query)
    .populate("courseId", "name code")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  return res.json({
    success: true,
    data: materials.map((m) => ({
      id: m._id,
      title: m.title,
      kind: m.kind,
      url: m.url,
      description: m.description,
      course: m.courseId?.name,
      code: m.courseId?.code,
    })),
    meta: pageMeta(total, page, limit),
  });
}

export async function createMaterial(req, res) {
  const institutionId = req.user.institutionId;
  const { courseId, title, kind, description } = req.body;
  let fileUrl = req.body.url;

  if (!courseId || !title) throw new ApiError(400, "Course and title are required");

  if (req.file) {
    const uploaded = await uploadBufferToGridFS(req.file.buffer, req.file.originalname, req.file.mimetype, {
      institutionId,
      uploadedBy: req.user.id,
      module: "materials",
      originalName: req.file.originalname,
    });
    fileUrl = `/api/storage/files/${uploaded.fileId}`;
  }

  if (!fileUrl) throw new ApiError(400, "File or URL is required");

  const material = await Material.create({
    institutionId,
    courseId,
    title,
    kind: kind || "document",
    url: fileUrl,
    description,
    uploadedBy: req.user.id,
  });

  await logActivity(req.user, "Uploaded material", "material", title, institutionId);
  return res.json({ success: true, data: { id: material._id } }, 201);
}

export async function deleteMaterial(req, res) {
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const mat = await Material.findOneAndDelete({ _id: id, institutionId });
  if (!mat) throw new ApiError(404, "Material not found");

  if (mat.url && mat.url.startsWith("/api/storage/files/")) {
    const fileId = mat.url.split("/").pop();
    await deleteFileFromGridFS(fileId);
  }

  return res.json({ success: true, data: { ok: true } });
}
