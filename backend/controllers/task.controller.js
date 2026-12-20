const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const taskService = require('../services/task.service');

const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Task created successfully',
    data: { task },
  });
});

const getTasks = asyncHandler(async (req, res) => {
  const { tasks, pagination } = await taskService.listTasks(req.query, req.user);
  return sendSuccess(res, {
    message: 'Tasks fetched successfully',
    data: { tasks },
    pagination,
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'Task fetched successfully',
    data: { task },
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.params.id, req.body, req.user);
  return sendSuccess(res, {
    message: 'Task updated successfully',
    data: { task },
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const result = await taskService.deleteTask(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'Task deleted successfully',
    data: result,
  });
});

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
