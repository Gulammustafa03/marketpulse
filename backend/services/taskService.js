const {
  Company,
  Lead,
  Notification,
  Task,
  User,
  TASK_PRIORITIES,
  TASK_STATUSES,
} = require('../models');
const ApiError = require('../utils/ApiError');
const { notifyUsers } = require('./notificationService');

const DUE_SOON_WINDOW_MS = 24 * 60 * 60 * 1000;

async function syncOverdueTasks() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  await Task.updateMany(
    {
      status: { $in: ['Pending', 'In Progress'] },
      dueDate: { $lt: startOfToday },
    },
    { $set: { status: 'Overdue' } }
  );
}

async function emitApproachingDueAlerts(filter = {}) {
  const now = new Date();
  const in24Hours = new Date(Date.now() + DUE_SOON_WINDOW_MS);

  const upcomingTasks = await Task.find({
    ...filter,
    status: { $in: ['Pending', 'In Progress'] },
    dueDate: { $gte: now, $lte: in24Hours },
  }).select('_id title assignedTo dueDate');

  for (const task of upcomingTasks) {
    const existing = await Notification.findOne({
      recipientId: task.assignedTo,
      type: 'TASK_DUE',
      entityType: 'Task',
      entityId: task._id,
    });
    if (!existing) {
      await notifyUsers({
        recipientIds: [task.assignedTo],
        type: 'TASK_DUE',
        title: 'Follow-Up Task Due Soon',
        message: `"${task.title}" is due within 24 hours.`,
        entityType: 'Task',
        entityId: task._id,
      });
    }
  }
}

function populateTaskQuery(query) {
  return query
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email')
    .populate('companyId', 'name industry location')
    .populate('leadId', 'title status');
}

async function listTasks(query, currentUser) {
  await syncOverdueTasks();

  const { status = '', priority = '', search = '', page = 1, limit = 25 } = query;
  const numericPage = Math.max(1, Number(page) || 1);
  const numericLimit = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (numericPage - 1) * numericLimit;

  const baseScope = {};
  if (currentUser.role === 'Sales Representative') {
    baseScope.assignedTo = currentUser._id;
  }

  await emitApproachingDueAlerts(baseScope);

  const filter = { ...baseScope };
  if (status && TASK_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (priority && TASK_PRIORITIES.includes(priority)) {
    filter.priority = priority;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [tasks, total, statusAgg] = await Promise.all([
    populateTaskQuery(Task.find(filter))
      .sort({ dueDate: 1, createdAt: -1 })
      .skip(skip)
      .limit(numericLimit),
    Task.countDocuments(filter),
    Task.aggregate([
      { $match: baseScope },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const statusCounts = TASK_STATUSES.reduce((acc, st) => {
    acc[st] = 0;
    return acc;
  }, {});
  for (const row of statusAgg) {
    if (statusCounts[row._id] !== undefined) {
      statusCounts[row._id] = row.count;
    }
  }

  return {
    tasks,
    statusCounts,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.max(1, Math.ceil(total / numericLimit)),
    },
  };
}

async function createTask(payload, currentUser) {
  const {
    title,
    description = '',
    assignedTo = null,
    companyId = null,
    leadId = null,
    dueDate,
    priority = 'Medium',
  } = payload;

  if (!title || !title.trim() || !dueDate) {
    throw new ApiError(400, 'Task title and dueDate are required.');
  }
  if (!TASK_PRIORITIES.includes(priority)) {
    throw new ApiError(400, `Invalid priority. Allowed: ${TASK_PRIORITIES.join(', ')}`);
  }

  const resolvedAssignee =
    currentUser.role === 'Sales Representative' ? currentUser._id : assignedTo || currentUser._id;

  const assigneeUser = await User.findById(resolvedAssignee);
  if (!assigneeUser) {
    throw new ApiError(404, 'Assigned user not found.');
  }

  if (companyId) {
    const company = await Company.findById(companyId);
    if (!company) throw new ApiError(404, 'Associated company not found.');
  }
  if (leadId) {
    const lead = await Lead.findById(leadId);
    if (!lead) throw new ApiError(404, 'Associated lead not found.');
  }

  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) {
    throw new ApiError(400, 'Invalid due date.');
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const initialStatus = due < startOfToday ? 'Overdue' : 'Pending';

  const task = await Task.create({
    title: title.trim(),
    description: description.trim(),
    assignedTo: assigneeUser._id,
    createdBy: currentUser._id,
    companyId: companyId || null,
    leadId: leadId || null,
    dueDate: due,
    priority,
    status: initialStatus,
  });

  await emitApproachingDueAlerts({ _id: task._id });

  return populateTaskQuery(Task.findById(task._id));
}

async function updateTask(taskId, payload, currentUser) {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  if (
    currentUser.role === 'Sales Representative' &&
    task.assignedTo.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied. You can only update tasks assigned to you.');
  }

  if (payload.title !== undefined) {
    if (!payload.title.trim()) throw new ApiError(400, 'Task title cannot be empty.');
    task.title = payload.title.trim();
  }
  if (payload.description !== undefined) task.description = payload.description.trim();
  if (payload.priority !== undefined) {
    if (!TASK_PRIORITIES.includes(payload.priority)) {
      throw new ApiError(400, `Invalid priority. Allowed: ${TASK_PRIORITIES.join(', ')}`);
    }
    task.priority = payload.priority;
  }
  if (payload.dueDate !== undefined) {
    const due = new Date(payload.dueDate);
    if (Number.isNaN(due.getTime())) throw new ApiError(400, 'Invalid due date.');
    task.dueDate = due;
  }
  if (payload.status !== undefined) {
    if (!TASK_STATUSES.includes(payload.status)) {
      throw new ApiError(400, `Invalid status. Allowed: ${TASK_STATUSES.join(', ')}`);
    }
    task.status = payload.status;
    task.completedAt = payload.status === 'Completed' ? new Date() : null;
  }
  if (
    payload.assignedTo !== undefined &&
    ['Admin', 'Sales Manager'].includes(currentUser.role)
  ) {
    const assignee = await User.findById(payload.assignedTo);
    if (!assignee) throw new ApiError(404, 'Assigned user not found.');
    task.assignedTo = assignee._id;
  }

  await task.save();
  return populateTaskQuery(Task.findById(task._id));
}

async function deleteTask(taskId, currentUser) {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }
  if (
    currentUser.role === 'Sales Representative' &&
    task.assignedTo.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied. You can only delete your own tasks.');
  }
  await Task.findByIdAndDelete(taskId);
  return { message: 'Task deleted successfully.' };
}

module.exports = {
  listTasks,
  createTask,
  updateTask,
  deleteTask,
  emitApproachingDueAlerts,
};
