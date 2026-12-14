import mongoose from "mongoose";
import { getGridFSBucket } from "../services/gridfs.service.js";
import { ApiError } from "../utils/http.js";

export async function downloadFile(req, res) {
  const { fileId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(fileId)) {
    throw new ApiError(400, "Invalid file ID");
  }

  const db = mongoose.connection.db;
  const filesCollection = db.collection("fs.files");
  const file = await filesCollection.findOne({ _id: new mongoose.Types.ObjectId(fileId) });

  if (!file) {
    throw new ApiError(404, "File not found");
  }

  // Tenant isolation check
  if (req.user.role !== "super_admin" && file.metadata?.institutionId) {
    if (file.metadata.institutionId.toString() !== req.user.institutionId) {
      throw new ApiError(403, "Access denied to this file");
    }
  }

  res.setHeader("Content-Type", file.contentType || "application/octet-stream");
  res.setHeader("Content-Disposition", `inline; filename="${file.metadata?.originalName || file.filename}"`);

  const bucket = getGridFSBucket();
  const downloadStream = bucket.openDownloadStream(file._id);

  downloadStream.on("error", (err) => {
    console.error("[gridfs] download stream error:", err);
    if (!res.headersSent) {
      res.status(404).json({ success: false, error: { message: "File stream error" } });
    }
  });

  downloadStream.pipe(res);
}
