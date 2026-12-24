import { User } from "../models/user.model.js";
import { Institution } from "../models/institution.model.js";
import { Student } from "../models/student.model.js";
import { Teacher } from "../models/teacher.model.js";
import { Course } from "../models/course.model.js";
import { Examination } from "../models/examination.model.js";
import { Attendance } from "../models/attendance.model.js";
import { Assignment } from "../models/assignment.model.js";
import { Department } from "../models/department.model.js";
import { Material } from "../models/material.model.js";
import { Result } from "../models/result.model.js";
import { Submission } from "../models/submission.model.js";
import { Notification } from "../models/notification.model.js";

export async function exportDatabaseBackup() {
  const timestamp = new Date().toISOString();
  const backup = {
    version: "1.0",
    timestamp,
    data: {
      institutions: await Institution.find({}).lean(),
      users: await User.find({}).lean(),
      students: await Student.find({}).lean(),
      teachers: await Teacher.find({}).lean(),
      departments: await Department.find({}).lean(),
      courses: await Course.find({}).lean(),
      examinations: await Examination.find({}).lean(),
      attendance: await Attendance.find({}).lean(),
      assignments: await Assignment.find({}).lean(),
      materials: await Material.find({}).lean(),
      results: await Result.find({}).lean(),
      submissions: await Submission.find({}).lean(),
      notifications: await Notification.find({}).lean(),
    },
  };
  return backup;
}

export async function restoreDatabaseBackup(backupData) {
  if (!backupData || !backupData.data) {
    throw new Error("Invalid backup data format");
  }
  const d = backupData.data;

  if (d.institutions?.length) {
    for (const item of d.institutions) {
      await Institution.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.users?.length) {
    for (const item of d.users) {
      await User.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.students?.length) {
    for (const item of d.students) {
      await Student.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.teachers?.length) {
    for (const item of d.teachers) {
      await Teacher.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.departments?.length) {
    for (const item of d.departments) {
      await Department.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.courses?.length) {
    for (const item of d.courses) {
      await Course.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.examinations?.length) {
    for (const item of d.examinations) {
      await Examination.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.attendance?.length) {
    for (const item of d.attendance) {
      await Attendance.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.assignments?.length) {
    for (const item of d.assignments) {
      await Assignment.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.materials?.length) {
    for (const item of d.materials) {
      await Material.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.results?.length) {
    for (const item of d.results) {
      await Result.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.submissions?.length) {
    for (const item of d.submissions) {
      await Submission.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }
  if (d.notifications?.length) {
    for (const item of d.notifications) {
      await Notification.updateOne({ _id: item._id }, item, { upsert: true });
    }
  }

  return { success: true, restoredAt: new Date().toISOString() };
}
