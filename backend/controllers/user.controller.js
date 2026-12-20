const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const userService = require('../services/user.service');

const getUsers = asyncHandler(async (req, res) => {
  const { users, pagination } = await userService.listUsers(req.query);
  return sendSuccess(res, {
    message: 'Users fetched successfully',
    data: { users },
    pagination,
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'User fetched successfully',
    data: { user },
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user);
  return sendSuccess(res, {
    message: 'User updated successfully',
    data: { user },
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const result = await userService.deleteOrDeactivateUser(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'User deactivated successfully',
    data: result,
  });
});

module.exports = { getUsers, getUserById, updateUser, deleteUser };
