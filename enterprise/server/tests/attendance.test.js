import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/index.js";
import { User } from "../src/models/user.model.js";
import { Institution } from "../src/models/institution.model.js";
import { Course } from "../src/models/course.model.js";
import { Teacher } from "../src/models/teacher.model.js";
import { Student } from "../src/models/student.model.js";
import { Enrolment } from "../src/models/enrolment.model.js";
import { Attendance } from "../src/models/attendance.model.js";
import bcrypt from "bcryptjs";

describe("Attendance Marking & Access Control Tests", () => {

  it("should allow authorized teacher or admin to mark attendance and update via upsert", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({ name: "Att Inst", code: "ATT", enabledModules: { attendance: true } });
    const adminUser = await User.create({ institutionId: inst._id, name: "Admin", email: "admin@att.edu", passwordHash, role: "institution_admin", status: "active" });
    const teacherUser = await User.create({ institutionId: inst._id, name: "Teacher", email: "teacher@att.edu", passwordHash, role: "teacher", status: "active" });
    const teacher = await Teacher.create({ institutionId: inst._id, userId: teacherUser._id, employeeCode: "T-01" });

    const course = await Course.create({ institutionId: inst._id, code: "CS101", name: "Intro", teacherId: teacher._id });
    const studentUser = await User.create({ institutionId: inst._id, name: "Student", email: "student@att.edu", passwordHash, role: "student", status: "active" });
    const student = await Student.create({ institutionId: inst._id, userId: studentUser._id, studentCode: "S-01" });
    await Enrolment.create({ institutionId: inst._id, studentId: student._id, courseId: course._id, status: "enrolled" });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "teacher@att.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const today = "2026-12-12";
    const markRes = await request(app)
      .post("/api/attendance")
      .set("Cookie", cookies)
      .send({
        courseId: course._id.toString(),
        date: today,
        records: [{ studentId: student._id.toString(), status: "present", remarks: "On time" }],
      });

    expect(markRes.status).toBe(200);
    expect(markRes.body.success).toBe(true);

    const record = await Attendance.findOne({ courseId: course._id, studentId: student._id, date: today });
    expect(record).toBeDefined();
    expect(record.status).toBe("present");

    // Test upsert / update existing attendance
    const updateRes = await request(app)
      .post("/api/attendance")
      .set("Cookie", cookies)
      .send({
        courseId: course._id.toString(),
        date: today,
        records: [{ studentId: student._id.toString(), status: "late", remarks: "10 mins late" }],
      });

    expect(updateRes.status).toBe(200);
    const updatedRecord = await Attendance.findOne({ courseId: course._id, studentId: student._id, date: today });
    expect(updatedRecord.status).toBe("late");
    expect(updatedRecord.remarks).toBe("10 mins late");
  });

  it("should prevent a teacher from marking attendance for an unassigned course", async () => {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const inst = await Institution.create({ name: "Att Inst 2", code: "ATT2", enabledModules: { attendance: true } });
    const teacherUser1 = await User.create({ institutionId: inst._id, name: "Teacher 1", email: "t1@att2.edu", passwordHash, role: "teacher", status: "active" });
    const teacherUser2 = await User.create({ institutionId: inst._id, name: "Teacher 2", email: "t2@att2.edu", passwordHash, role: "teacher", status: "active" });
    const teacher1 = await Teacher.create({ institutionId: inst._id, userId: teacherUser1._id, employeeCode: "T-01" });
    const teacher2 = await Teacher.create({ institutionId: inst._id, userId: teacherUser2._id, employeeCode: "T-02" });

    const courseForTeacher2 = await Course.create({ institutionId: inst._id, code: "CS202", name: "Advanced", teacherId: teacher2._id });
    const studentUser = await User.create({ institutionId: inst._id, name: "Student", email: "s@att2.edu", passwordHash, role: "student", status: "active" });
    const student = await Student.create({ institutionId: inst._id, userId: studentUser._id, studentCode: "S-02" });

    const loginRes = await request(app).post("/api/auth/login").send({ email: "t1@att2.edu", password: "Password@123" });
    const cookies = loginRes.headers["set-cookie"];

    const markRes = await request(app)
      .post("/api/attendance")
      .set("Cookie", cookies)
      .send({
        courseId: courseForTeacher2._id.toString(),
        date: "2026-12-12",
        records: [{ studentId: student._id.toString(), status: "present" }],
      });

    expect(markRes.status).toBe(403);
    expect(markRes.body.success).toBe(false);
  });

});
