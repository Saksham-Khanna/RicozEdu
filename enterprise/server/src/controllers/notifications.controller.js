import { Notification } from "../models/notification.model.js";
import { paging, pageMeta } from "../utils/http.js";

export async function listNotifications(req, res) {
  const userId = req.user.id;
  const { page, limit, skip } = paging(req.query);
  const unreadOnly = req.query.unread === "1";

  const query = { userId };
  if (unreadOnly) query.readAt = null;

  const total = await Notification.countDocuments(query);
  const unreadCount = await Notification.countDocuments({ userId, readAt: null });
  const notifs = await Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit);

  return res.json({
    success: true,
    data: notifs.map((n) => ({
      id: n._id,
      type: n.type,
      title: n.title,
      message: n.message,
      link: n.link,
      read_at: n.readAt,
      created_at: n.createdAt,
    })),
    meta: { ...pageMeta(total, page, limit), unread: unreadCount },
  });
}

export async function markNotificationRead(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  if (id === "all") {
    await Notification.updateMany({ userId, readAt: null }, { readAt: new Date() });
  } else {
    await Notification.findOneAndUpdate({ _id: id, userId }, { readAt: new Date() });
  }
  return res.json({ success: true, data: { ok: true } });
}
