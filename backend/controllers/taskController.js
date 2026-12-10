const asyncHandler = require('../utils/asyncHandler');
const taskService = require('../services/taskService');

const listTasks = asyncHandler(async (req, res) => {
  const result = await taskService.listTasks(req.query, req.user);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.body, req.user);
  res.status(201).json({
    success: true,
    message: 'Task created successfully.',
    task,
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.params.id, req.body, req.user);
  res.status(200).json({
    success: true,
    message: 'Task updated successfully.',
    task,
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const result = await taskService.deleteTask(req.params.id, req.user);
  res.status(200).json({
    success: true,
    ...result,
  });
});

module.exports = {
  listTasks,
  createTask,
  updateTask,
  deleteTask,
};
