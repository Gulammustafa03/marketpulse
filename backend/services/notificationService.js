const { Notification, User, NOTIFICATION_TYPES } = require('../models');
const { getIO } = require('../config/socket');
const ApiError = require('../utils/ApiError');

/**
 * Persists notifications in MongoDB and emits real-time Socket.IO alerts to recipients.
 */
async function notifyUsers({
  recipientIds = [],
  type,
  title,
  message,
  entityType = 'System',
  entityId = null,
}) {
  if (!NOTIFICATION_TYPES.includes(type)) {
    throw new ApiError(400, `Invalid notification type: ${type}`);
  }

  const uniqueIds = [...new Set(recipientIds.filter(Boolean).map((id) => id.toString()))];
  if (uniqueIds.length === 0) return [];

  const docs = await Notification.insertMany(
    uniqueIds.map((recipientId) => ({
      recipientId,
      type,
      title,
      message,
      entityType,
      entityId,
    }))
  );

  const io = getIO();
  if (io) {
    for (const doc of docs) {
      io.to(`user:${doc.recipientId.toString()}`).emit('notification:new', doc);
    }
  }

  return docs;
}

async function getRoleRecipientIds(roles = []) {
  const users = await User.find({ role: { $in: roles }, isActive: true }).select('_id');
  return users.map((u) => u._id);
}

async function listNotifications(query, currentUser) {
  const { unreadOnly = 'false', page = 1, limit = 25 } = query;
  const numericPage = Math.max(1, Number(page) || 1);
  const numericLimit = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (numericPage - 1) * numericLimit;

  const filter = { recipientId: currentUser._id };
  if (unreadOnly === 'true') {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(numericLimit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientId: currentUser._id, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.max(1, Math.ceil(total / numericLimit)),
    },
  };
}

async function markAsRead(notificationId, currentUser) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId: currentUser._id },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }
  return notification;
}

async function markAllAsRead(currentUser) {
  await Notification.updateMany(
    { recipientId: currentUser._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return { message: 'All notifications marked as read.' };
}

async function deleteNotification(notificationId, currentUser) {
  const deleted = await Notification.findOneAndDelete({
    _id: notificationId,
    recipientId: currentUser._id,
  });
  if (!deleted) {
    throw new ApiError(404, 'Notification not found.');
  }
  return { message: 'Notification deleted.' };
}

module.exports = {
  notifyUsers,
  getRoleRecipientIds,
  listNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
