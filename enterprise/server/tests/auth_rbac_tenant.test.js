import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/index.js";
import { User } from "../src/models/user.model.js";
import { Institution } from "../src/models/institution.model.js";
import { Student } from "../src/models/student.model.js";
import bcrypt from "bcryptjs";

describe("Authentication, RBAC & Multi-Tenant Isolation Tests", () => {
  
  describe("1. Authentication Tests", () => {
    it("should login successfully with valid credentials and return user info", async () => {
      console.log("-> 1.1 start");
      const passwordHash = await bcrypt.hash("Password@123", 10);
      const inst = await Institution.create({ name: "Test Inst", code: "TST" });
      await User.create({
        institutionId: inst._id,
        name: "Test User",
        email: "testuser@tst.edu",
        passwordHash,
        role: "institution_admin",
        status: "active",
      });

      const res = await request(app).post("/api/auth/login").send({
        email: "testuser@tst.edu",
        password: "Password@123",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.role).toBe("institution_admin");

      const cookies = res.headers["set-cookie"];
      expect(cookies).toBeDefined();

      const meRes = await request(app)
        .get("/api/me")
        .set("Cookie", cookies);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.email).toBe("testuser@tst.edu");
      console.log("-> 1.1 end");
    });

    it("should fail login with incorrect password", async () => {
      console.log("-> 1.2 start");
      const passwordHash = await bcrypt.hash("Password@123", 10);
      const inst = await Institution.create({ name: "Test Inst 2", code: "TST2" });
      await User.create({
        institutionId: inst._id,
        name: "Test User 2",
        email: "testuser2@tst.edu",
        passwordHash,
        role: "student",
        status: "active",
      });

      const res = await request(app).post("/api/auth/login").send({
        email: "testuser2@tst.edu",
        password: "WrongPassword",
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      console.log("-> 1.2 end");
    });

    it("should reject access to protected routes without authentication", async () => {
      console.log("-> 1.3 start");
      const res = await request(app).get("/api/me");
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      console.log("-> 1.3 end");
    });

    it("should clear session cookie on logout", async () => {
      console.log("-> 1.4 start");
      const passwordHash = await bcrypt.hash("Password@123", 10);
      const inst = await Institution.create({ name: "Test Inst 3", code: "TST3" });
      await User.create({
        institutionId: inst._id,
        name: "Logout User",
        email: "logout@tst.edu",
        passwordHash,
        role: "student",
        status: "active",
      });

      const loginRes = await request(app).post("/api/auth/login").send({
        email: "logout@tst.edu",
        password: "Password@123",
      });

      const cookies = loginRes.headers["set-cookie"];

      const logoutRes = await request(app)
        .post("/api/auth/logout")
        .set("Cookie", cookies);

      expect(logoutRes.status).toBe(200);

      const meRes = await request(app)
        .get("/api/me")
        .set("Cookie", logoutRes.headers["set-cookie"] || cookies);

      expect(meRes.status).toBe(401);
      console.log("-> 1.4 end");
    });
  });

  describe("2. RBAC Tests", () => {
    it("should prevent student or teacher from accessing super_admin endpoints", async () => {
      console.log("-> 2.1 start");
      const passwordHash = await bcrypt.hash("Password@123", 10);
      const inst = await Institution.create({ name: "RBAC Inst", code: "RBAC" });
      await User.create({
        institutionId: inst._id,
        name: "Student User",
        email: "student@rbac.edu",
        passwordHash,
        role: "student",
        status: "active",
      });

      const loginRes = await request(app).post("/api/auth/login").send({
        email: "student@rbac.edu",
        password: "Password@123",
      });

      const cookies = loginRes.headers["set-cookie"];

      const res = await request(app)
        .get("/api/institutions")
        .set("Cookie", cookies);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      console.log("-> 2.1 end");
    });
  });

  describe("3. Multi-Tenant Isolation Tests", () => {
    it("should prevent Institution A from reading or updating Institution B's students", async () => {
      console.log("-> 3.1 start");
      const instA = await Institution.create({ name: "Inst A", code: "INA" });
      const instB = await Institution.create({ name: "Inst B", code: "INB" });

      const hashA = await bcrypt.hash("Password@123", 10);
      const hashB = await bcrypt.hash("Password@123", 10);

      await User.create({ institutionId: instA._id, name: "Admin A", email: "admin@ina.edu", passwordHash: hashA, role: "institution_admin", status: "active" });
      await User.create({ institutionId: instB._id, name: "Admin B", email: "admin@inb.edu", passwordHash: hashB, role: "institution_admin", status: "active" });

      const studentUserB = await User.create({ institutionId: instB._id, name: "Student B", email: "student@inb.edu", passwordHash: hashB, role: "student", status: "active" });
      const studentB = await Student.create({
        institutionId: instB._id,
        userId: studentUserB._id,
        studentCode: "INB-001",
        status: "active",
      });

      const loginResA = await request(app).post("/api/auth/login").send({ email: "admin@ina.edu", password: "Password@123" });
      const cookiesA = loginResA.headers["set-cookie"];

      const getRes = await request(app)
        .get(`/api/students/${studentB._id}`)
        .set("Cookie", cookiesA);

      expect(getRes.status).toBe(404);

      const createRes = await request(app)
        .post("/api/students")
        .set("Cookie", cookiesA)
        .send({
          name: "Hacked Student",
          email: "hack@ina.edu",
          password: "Password@123",
          studentCode: "INA-HACK",
          institutionId: instB._id.toString(),
        });

      expect(createRes.status).toBe(201);
      const createdStudent = await Student.findOne({ studentCode: "INA-HACK" });
      expect(createdStudent.institutionId.toString()).toBe(instA._id.toString());
      console.log("-> 3.1 end");
    });
  });

});
