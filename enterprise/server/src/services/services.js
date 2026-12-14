import { ActivityLog } from "../models/activityLog.model.js";
import { Notification } from "../models/notification.model.js";
import { User } from "../models/user.model.js";
import { Enrolment } from "../models/enrolment.model.js";
import { Student } from "../models/student.model.js";
import { ParentStudent } from "../models/parentStudent.model.js";

export async function logActivity(user, action, entity, details, institutionId) {
  try {
    await ActivityLog.create({
      institutionId: institutionId || user?.institutionId || null,
      userId: user?.id || null,
      action,
      entity: entity || null,
      details: details || null,
    });
  } catch (e) {
    console.error("activity log failed", e);
  }
}

export async function notifyUsers(institutionId, userIds, note) {
  const ids = [...new Set(userIds)];
  if (!ids.length) return;
  await Notification.insertMany(
    ids.map((userId) => ({
      institutionId: institutionId || null,
      userId,
      type: note.type || "system",
      title: note.title,
      message: note.message,
      link: note.link || null,
    }))
  );
}

export async function notifyRoles(institutionId, roles, note) {
  const users = await User.find({ institutionId, role: { $in: roles }, status: "active" }).select("_id");
  await notifyUsers(institutionId, users.map((u) => u._id), note);
}

export async function notifyCourseAudience(institutionId, courseId, note, includeParents = true) {
  const enrols = await Enrolment.find({ courseId, status: "enrolled" }).populate("studentId");
  const studentUserIds = [];
  const studentIds = [];
  for (const e of enrols) {
    if (e.studentId) {
      studentIds.push(e.studentId._id);
      if (e.studentId.userId) studentUserIds.push(e.studentId.userId);
    }
  }
  const ids = [...studentUserIds];
  if (includeParents && studentIds.length) {
    const parents = await ParentStudent.find({ studentId: { $in: studentIds } });
    ids.push(...parents.map((p) => p.parentUserId));
  }
  await notifyUsers(institutionId, ids, note);
}
