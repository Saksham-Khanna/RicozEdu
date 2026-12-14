import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/index.js";
import { User } from "../src/models/user.model.js";
import { Institution } from "../src/models/institution.model.js";
import { Course } from "../src/models/course.model.js";
import { Teacher } from "../src/models/teacher.model.js";
import { Student } from "../src/models/student.model.js";
import { Enrolment } from "../src/models/enrolment.model.js";
import { Examination } from "../src/models/examination.model.js";
import { Result } from "../src/models/result.model.js";
import { Attendance } from "../src/models/attendance.model.js";
import { ParentStudent } from "../src/models/parentStudent.model.js";
import bcrypt from "bcryptjs";

describe("Professional PDF & Print Export System Tests", () => {

  it("should generate a student report card for published examinations and enforce publishing restrictions", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({ name: "Report Inst", code: "REP", enabledModules: { reports: true } });
    const adminUser = await User.create({ institutionId: inst._id, name: "Admin", email: "admin@rep.edu", passwordHash, role: "institution_admin", status: "active" });

    const course = await Course.create({ institutionId: inst._id, code: "CS101", name: "Programming" });
    const studentUser = await User.create({ institutionId: inst._id, name: "Student", email: "student@rep.edu", passwordHash, role: "student", status: "active" });
    const student = await Student.create({ institutionId: inst._id, userId: studentUser._id, studentCode: "REP-01" });

    const publishedExam = await Examination.create({
      institutionId: inst._id,
      courseId: course._id,
      title: "Midterm Exam",
      examDate: "2026-10-10",
      totalMarks: 100,
      status: "published",
    });

    const scheduledExam = await Examination.create({
      institutionId: inst._id,
      courseId: course._id,
      title: "Final Exam",
      examDate: "2026-12-12",
      totalMarks: 100,
      status: "scheduled",
    });

    await Result.create({
      institutionId: inst._id,
      examId: publishedExam._id,
      studentId: student._id,
      marks: 85,
      grade: "A",
    });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "student@rep.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    // Request published exam report card -> 200 OK
    const pubRes = await request(app)
      .get(`/api/reports/report-card?studentId=${student._id}&examId=${publishedExam._id}`)
      .set("Cookie", cookies);

    expect(pubRes.status).toBe(200);
    expect(pubRes.body.success).toBe(true);
    expect(pubRes.body.data.result.marks).toBe(85);
    expect(pubRes.body.data.result.percentage).toBe(85);

    // Request scheduled/unpublished exam report card -> 404 Not Found
    const schRes = await request(app)
      .get(`/api/reports/report-card?studentId=${student._id}&examId=${scheduledExam._id}`)
      .set("Cookie", cookies);

    expect(schRes.status).toBe(404);
    expect(schRes.body.success).toBe(false);
  });

  it("should enforce multi-tenant and parent-child authorization on attendance reports", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const instA = await Institution.create({ name: "Inst A", code: "R-INA", enabledModules: { reports: true } });
    const instB = await Institution.create({ name: "Inst B", code: "R-INB", enabledModules: { reports: true } });

    await User.create({ institutionId: instA._id, name: "Admin A", email: "admin@r-ina.edu", passwordHash, role: "institution_admin", status: "active" });

    const studentUserA = await User.create({ institutionId: instA._id, name: "Student A", email: "student@r-ina.edu", passwordHash, role: "student", status: "active" });
    const studentA = await Student.create({ institutionId: instA._id, userId: studentUserA._id, studentCode: "RA-01" });

    const parentUser = await User.create({ institutionId: instA._id, name: "Parent", email: "parent@r-ina.edu", passwordHash, role: "parent", status: "active" });
    await ParentStudent.create({ institutionId: instA._id, parentUserId: parentUser._id, studentId: studentA._id });

    const loginResParent = await request(app).post("/api/auth/login").send({ email: "parent@r-ina.edu", password: "Password@123" });
    const cookiesParent = loginResParent.headers["set-cookie"];

    // Parent accessing linked student A report -> 200 OK
    const attRes = await request(app)
      .get(`/api/reports/attendance-report?studentId=${studentA._id}`)
      .set("Cookie", cookiesParent);

    expect(attRes.status).toBe(200);
    expect(attRes.body.success).toBe(true);

    // Parent accessing unlinked student from Inst B -> 404 or 403
    const studentUserB = await User.create({ institutionId: instB._id, name: "Student B", email: "student@r-inb.edu", passwordHash, role: "student", status: "active" });
    const studentB = await Student.create({ institutionId: instB._id, userId: studentUserB._id, studentCode: "RB-01" });

    const attResB = await request(app)
      .get(`/api/reports/attendance-report?studentId=${studentB._id}`)
      .set("Cookie", cookiesParent);

    expect(attResB.status).toBeGreaterThanOrEqual(400);
  });

});
