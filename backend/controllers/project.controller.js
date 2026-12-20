const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const projectService = require('../services/project.service');

const createProject = asyncHandler(async (req, res) => {
  const project = await projectService.createProject(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Project created successfully',
    data: { project },
  });
});

const getProjects = asyncHandler(async (req, res) => {
  const { projects, pagination } = await projectService.listProjects(req.query, req.user);
  return sendSuccess(res, {
    message: 'Projects fetched successfully',
    data: { projects },
    pagination,
  });
});

const getProjectById = asyncHandler(async (req, res) => {
  const result = await projectService.getProjectById(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'Project fetched successfully',
    data: result,
  });
});

const updateProject = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject(req.params.id, req.body, req.user);
  return sendSuccess(res, {
    message: 'Project updated successfully',
    data: { project },
  });
});

const deleteProject = asyncHandler(async (req, res) => {
  const result = await projectService.deleteProject(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'Project deleted successfully',
    data: result,
  });
});

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
