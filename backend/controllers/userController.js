const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/userService');

const listUsers = asyncHandler(async (req, res) => {
  const query = { ...req.query };

  // Sales Managers may inspect Sales Representatives for assignment workflows.
  if (req.user.role === 'Sales Manager') {
    query.role = 'Sales Representative';
  }

  const result = await userService.listUsers(query);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  res.status(200).json({
    success: true,
    user,
  });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({
    success: true,
    message: 'User created successfully.',
    user,
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user._id);
  res.status(200).json({
    success: true,
    message: 'User updated successfully.',
    user,
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const result = await userService.deleteUser(req.params.id, req.user._id);
  res.status(200).json({
    success: true,
    ...result,
  });
});

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
};
