import mongoose from "mongoose";
import { Readable } from "stream";

export function getGridFSBucket() {
  if (!mongoose.connection.db) {
    throw new Error("Mongoose connection database is not initialized yet.");
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: "fs",
  });
}

export function uploadBufferToGridFS(buffer, originalName, contentType, metadata) {
  return new Promise((resolve, reject) => {
    const b = getGridFSBucket();
    const filename = `${Date.now()}-${originalName.replace(/\s+/g, "_")}`;
    const uploadStream = b.openUploadStream(filename, {
      contentType: contentType || "application/octet-stream",
      metadata: metadata || {},
    });

    const readableStream = new Readable();
    readableStream.push(buffer);
    readableStream.push(null);

    uploadStream.on("error", (err) => reject(err));
    uploadStream.on("finish", () => {
      resolve({
        fileId: uploadStream.id,
        filename,
        contentType,
        length: uploadStream.length,
      });
    });

    readableStream.pipe(uploadStream);
  });
}

export async function deleteFileFromGridFS(fileId) {
  try {
    const b = getGridFSBucket();
    const _id = new mongoose.Types.ObjectId(fileId);
    await b.delete(_id);
  } catch (e) {
    console.error("[gridfs] delete failed:", e);
  }
}
