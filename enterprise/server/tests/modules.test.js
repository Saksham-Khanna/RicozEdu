import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/index.js";
import { User } from "../src/models/user.model.js";
import { Institution } from "../src/models/institution.model.js";
import bcrypt from "bcryptjs";

describe("Module Access Control & Module Guard Tests", () => {
  
  it("should allow access to modules when enabled", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({
      name: "Enabled Inst",
      code: "ENB",
      enabledModules: { attendance: true, exams: true, assignments: true, materials: true, reports: true },
    });
    const user = await User.create({
      institutionId: inst._id,
      name: "Admin ENB",
      email: "admin@enb.edu",
      passwordHash,
      role: "institution_admin",
      status: "active",
    });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "admin@enb.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    // Test attendance module
    const attRes = await request(app).get("/api/attendance").set("Cookie", cookies);
    expect(attRes.status).toBe(200);

    // Test exams module
    const examRes = await request(app).get("/api/exams").set("Cookie", cookies);
    expect(examRes.status).toBe(200);

    // Test assignments module
    const asgRes = await request(app).get("/api/assignments").set("Cookie", cookies);
    expect(asgRes.status).toBe(200);

    // Test materials module
    const matRes = await request(app).get("/api/materials").set("Cookie", cookies);
    expect(matRes.status).toBe(200);

    // Test reports module
    const repRes = await request(app).get("/api/reports").set("Cookie", cookies);
    expect(repRes.status).toBe(200);
  });

  it("should block attendance module with 403 when disabled", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({
      name: "Disabled Inst",
      code: "DIS",
      enabledModules: { attendance: false, exams: true, assignments: true, materials: true, reports: true },
    });
    await User.create({
      institutionId: inst._id,
      name: "Admin DIS",
      email: "admin@dis.edu",
      passwordHash,
      role: "institution_admin",
      status: "active",
    });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "admin@dis.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const res = await request(app).get("/api/attendance").set("Cookie", cookies);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("should block exams module with 403 when disabled", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({
      name: "Disabled Exams Inst",
      code: "DEX",
      enabledModules: { attendance: true, exams: false, assignments: true, materials: true, reports: true },
    });
    await User.create({
      institutionId: inst._id,
      name: "Admin DEX",
      email: "admin@dex.edu",
      passwordHash,
      role: "institution_admin",
      status: "active",
    });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "admin@dex.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const res = await request(app).get("/api/exams").set("Cookie", cookies);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("should block assignments module with 403 when disabled", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({
      name: "Disabled Assignments Inst",
      code: "DAS",
      enabledModules: { attendance: true, exams: true, assignments: false, materials: true, reports: true },
    });
    await User.create({
      institutionId: inst._id,
      name: "Admin DAS",
      email: "admin@das.edu",
      passwordHash,
      role: "institution_admin",
      status: "active",
    });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "admin@das.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const res = await request(app).get("/api/assignments").set("Cookie", cookies);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("should block materials module with 403 when disabled", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({
      name: "Disabled Materials Inst",
      code: "DMT",
      enabledModules: { attendance: true, exams: true, assignments: true, materials: false, reports: true },
    });
    await User.create({
      institutionId: inst._id,
      name: "Admin DMT",
      email: "admin@dmt.edu",
      passwordHash,
      role: "institution_admin",
      status: "active",
    });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "admin@dmt.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const res = await request(app).get("/api/materials").set("Cookie", cookies);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("should block reports module with 403 when disabled", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({
      name: "Disabled Reports Inst",
      code: "DRP",
      enabledModules: { attendance: true, exams: true, assignments: true, materials: true, reports: false },
    });
    await User.create({
      institutionId: inst._id,
      name: "Admin DRP",
      email: "admin@drp.edu",
      passwordHash,
      role: "institution_admin",
      status: "active",
    });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "admin@drp.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const res = await request(app).get("/api/reports").set("Cookie", cookies);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("should reject unauthenticated users attempting to access guarded module endpoints", async () => {
    const res = await request(app).get("/api/attendance");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

});
