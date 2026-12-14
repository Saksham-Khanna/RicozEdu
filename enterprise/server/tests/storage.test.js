import { describe, it, expect } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { app } from "../src/index.js";
import { User } from "../src/models/user.model.js";
import { Institution } from "../src/models/institution.model.js";
import { Course } from "../src/models/course.model.js";
import { Material } from "../src/models/material.model.js";
import bcrypt from "bcryptjs";

describe("GridFS File Storage & Upload Security Tests", () => {

  it("should successfully upload an allowed file type (PDF) as learning material and allow authorized download", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({
      name: "Storage Inst A",
      code: "S1",
      enabledModules: { materials: true },
    });
    await User.create({
      institutionId: inst._id,
      name: "Admin S1",
      email: "admin@s1.edu",
      passwordHash,
      role: "institution_admin",
      status: "active",
    });
    const course = await Course.create({
      institutionId: inst._id,
      code: "MAT101",
      name: "Materials Course",
    });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "admin@s1.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const pdfBuffer = Buffer.from("%PDF-1.4 test pdf content");

    const uploadRes = await request(app)
      .post("/api/materials")
      .set("Cookie", cookies)
      .field("title", "Lecture 1 Notes")
      .field("courseId", course._id.toString())
      .field("kind", "document")
      .attach("file", pdfBuffer, { filename: "lecture1.pdf", contentType: "application/pdf" });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.success).toBe(true);

    const materialId = uploadRes.body.data.id;
    const material = await Material.findById(materialId);
    expect(material).toBeDefined();
    expect(material.url.startsWith("/api/storage/files/")).toBe(true);

    const fileId = material.url.split("/").pop();

    // Download file as authorized user
    const downloadRes = await request(app)
      .get(`/api/storage/files/${fileId}`)
      .set("Cookie", cookies);

    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers["content-type"]).toBe("application/pdf");
    expect(downloadRes.body).toEqual(pdfBuffer);
  });

  it("should reject unsupported MIME types (e.g. application/x-msdownload)", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({
      name: "Storage Inst B",
      code: "S2",
      enabledModules: { materials: true },
    });
    await User.create({
      institutionId: inst._id,
      name: "Admin S2",
      email: "admin@s2.edu",
      passwordHash,
      role: "institution_admin",
      status: "active",
    });
    const course = await Course.create({
      institutionId: inst._id,
      code: "MAT102",
      name: "Materials Course 2",
    });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "admin@s2.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const exeBuffer = Buffer.from("fake executable content");

    const uploadRes = await request(app)
      .post("/api/materials")
      .set("Cookie", cookies)
      .field("title", "Malicious File")
      .field("courseId", course._id.toString())
      .field("kind", "document")
      .attach("file", exeBuffer, { filename: "malware.exe", contentType: "application/x-msdownload" });

    expect(uploadRes.status).toBe(400);
    expect(uploadRes.body.success).toBe(false);
  });

  it("should enforce multi-tenant isolation on file downloads", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const instA = await Institution.create({ name: "Inst A", code: "S-INA", enabledModules: { materials: true } });
    const instB = await Institution.create({ name: "Inst B", code: "S-INB", enabledModules: { materials: true } });

    await User.create({ institutionId: instA._id, name: "Admin A", email: "admin@s-ina.edu", passwordHash, role: "institution_admin", status: "active" });
    await User.create({ institutionId: instB._id, name: "Admin B", email: "admin@s-inb.edu", passwordHash, role: "institution_admin", status: "active" });

    const courseA = await Course.create({ institutionId: instA._id, code: "MATA", name: "Course A" });

    const loginResA = await request(app).post("/api/auth/login").send({ email: "admin@s-ina.edu", password: "Password@123" });
    const cookiesA = loginResA.headers["set-cookie"];

    const loginResB = await request(app).post("/api/auth/login").send({ email: "admin@s-inb.edu", password: "Password@123" });
    const cookiesB = loginResB.headers["set-cookie"];

    const pdfBuffer = Buffer.from("Secret Inst A Content");
    const uploadRes = await request(app)
      .post("/api/materials")
      .set("Cookie", cookiesA)
      .field("title", "Secret Notes")
      .field("courseId", courseA._id.toString())
      .field("kind", "document")
      .attach("file", pdfBuffer, { filename: "secret.pdf", contentType: "application/pdf" });

    expect(uploadRes.status).toBe(201);
    const material = await Material.findById(uploadRes.body.data.id);
    const fileId = material.url.split("/").pop();

    // Inst B user attempts to download Inst A's file
    const downloadResB = await request(app)
      .get(`/api/storage/files/${fileId}`)
      .set("Cookie", cookiesB);

    expect(downloadResB.status).toBe(403);
    expect(downloadResB.body.success).toBe(false);
  });

  it("should delete associated GridFS file when material is deleted", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({ name: "Del Inst", code: "SDEL", enabledModules: { materials: true } });
    await User.create({ institutionId: inst._id, name: "Admin Del", email: "admin@sdel.edu", passwordHash, role: "institution_admin", status: "active" });
    const course = await Course.create({ institutionId: inst._id, code: "MATDEL", name: "Course Del" });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "admin@sdel.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const pdfBuffer = Buffer.from("To be deleted");
    const uploadRes = await request(app)
      .post("/api/materials")
      .set("Cookie", cookies)
      .field("title", "Temp Material")
      .field("courseId", course._id.toString())
      .field("kind", "document")
      .attach("file", pdfBuffer, { filename: "temp.pdf", contentType: "application/pdf" });

    const materialId = uploadRes.body.data.id;
    const material = await Material.findById(materialId);
    const fileId = material.url.split("/").pop();

    const db = mongoose.connection.db;
    const filesCollection = db.collection("fs.files");
    const fileBefore = await filesCollection.findOne({ _id: new mongoose.Types.ObjectId(fileId) });
    expect(fileBefore).toBeDefined();

    // Delete material
    const delRes = await request(app)
      .delete(`/api/materials/${materialId}`)
      .set("Cookie", cookies);

    expect(delRes.status).toBe(200);

    const fileAfter = await filesCollection.findOne({ _id: new mongoose.Types.ObjectId(fileId) });
    expect(fileAfter).toBeNull();
  });

});
