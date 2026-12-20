const mongoose = require('mongoose');
const Project = require('../models/Project');
const User = require('../models/User');
const { ROLES } = require('../utils/constants');
const ApiError = require('../utils/ApiError');
const {
  buildProjectAccessFilter,
  canViewProject,
  canManageProject,
} = require('../utils/accessControl');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');
const { logActivity } = require('./activity.service');

const POPULATE_FIELDS = [
  { path: 'projectManager', select: 'name email role jobTitle' },
  { path: 'members', select: 'name email role jobTitle isActive' },
  { path: 'createdBy', select: 'name email role' },
];

async function validateActiveUsers(userIds = [], label = 'Member') {
  const uniqueIds = [...new Set(userIds.map((id) => id.toString()))];
  if (uniqueIds.length === 0) return [];

  const users = await User.find({
    _id: { $in: uniqueIds },
    isActive: true,
  }).select('_id role');

  if (users.length !== uniqueIds.length) {
    throw new ApiError(400, `One or more ${label.toLowerCase()} IDs do not exist or are inactive`);
  }

  return uniqueIds;
}

async function recalculateProjectProgress(projectId) {
  const Task = mongoose.models.Task;
  if (!Task) return 0;

  const stats = await Task.aggregate([
    { $match: { project: new mongoose.Types.ObjectId(projectId) } },
    {
      $group: {
        _id: '$project',
        avgProgress: { $avg: '$progress' },
      },
    },
  ]);

  const progress = stats.length > 0 ? Math.round(stats[0].avgProgress) : 0;
  await Project.findByIdAndUpdate(projectId, { progress });
  return progress;
}

async function createProject(payload, actor) {
  const projectKey = payload.projectKey.toUpperCase().trim();
  const existing = await Project.findOne({ projectKey });
  if (existing) {
    throw new ApiError(409, `A project with key "${projectKey}" already exists`);
  }

  // Only Admin can assign someone else as Project Manager; PM defaults to self
  let projectManagerId = actor._id.toString();
  if (actor.role === ROLES.ADMIN && payload.projectManager) {
    projectManagerId = payload.projectManager.toString();
    const pmUser = await User.findOne({ _id: projectManagerId, isActive: true });
    if (!pmUser) {
      throw new ApiError(400, 'Assigned project manager does not exist or is inactive');
    }
    if (![ROLES.ADMIN, ROLES.PROJECT_MANAGER].includes(pmUser.role)) {
      throw new ApiError(400, 'Assigned project manager must have the Project Manager or Admin role');
    }
  }

  const requestedMembers = Array.isArray(payload.members) ? payload.members : [];
  const validMembers = await validateActiveUsers([...requestedMembers, projectManagerId], 'Member');

  const project = await Project.create({
    projectKey,
    name: payload.name,
    description: payload.description || '',
    status: payload.status || 'Active',
    startDate: new Date(payload.startDate),
    endDate: new Date(payload.endDate),
    projectManager: projectManagerId,
    members: validMembers,
    createdBy: actor._id,
  });

  await logActivity({
    project: project._id,
    actor: actor._id,
    action: 'PROJECT_CREATED',
    entityType: 'Project',
    entityId: project._id,
    summary: `${actor.name} created project "${project.name}" (${project.projectKey})`,
    metadata: { projectKey: project.projectKey, status: project.status },
  });

  return Project.findById(project._id).populate(POPULATE_FIELDS);
}

async function listProjects(query = {}, user) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 50 });
  const accessFilter = buildProjectAccessFilter(user);
  const filters = [accessFilter];

  if (query.status) {
    filters.push({ status: query.status });
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filters.push({
      $or: [{ name: regex }, { projectKey: regex }, { description: regex }],
    });
  }

  const finalFilter = filters.length === 1 ? filters[0] : { $and: filters };

  const allowedSorts = {
    createdAt: 'createdAt',
    startDate: 'startDate',
    endDate: 'endDate',
    name: 'name',
    progress: 'progress',
  };
  const sortField = allowedSorts[query.sortBy] || 'createdAt';
  const sortOrder = query.order === 'asc' ? 1 : -1;

  const [projects, total] = await Promise.all([
    Project.find(finalFilter)
      .populate(POPULATE_FIELDS)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit),
    Project.countDocuments(finalFilter),
  ]);

  return {
    projects,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

async function getProjectById(projectId, user) {
  const project = await Project.findById(projectId).populate(POPULATE_FIELDS);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  if (!canViewProject(project, user)) {
    throw new ApiError(403, 'You do not have access to this project');
  }

  const Task = mongoose.models.Task;
  const Bug = mongoose.models.Bug;

  const [taskCount, completedTaskCount, openBugCount] = await Promise.all([
    Task ? Task.countDocuments({ project: project._id }) : 0,
    Task ? Task.countDocuments({ project: project._id, status: 'Completed' }) : 0,
    Bug
      ? Bug.countDocuments({
          project: project._id,
          status: { $in: ['Open', 'Assigned', 'In Progress'] },
        })
      : 0,
  ]);

  return {
    project,
    metrics: {
      taskCount,
      completedTaskCount,
      openBugCount,
    },
  };
}

async function updateProject(projectId, payload, actor) {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  if (!canManageProject(project, actor)) {
    throw new ApiError(403, 'You do not have permission to edit this project');
  }

  if (payload.name !== undefined) project.name = payload.name;
  if (payload.description !== undefined) project.description = payload.description;
  if (payload.status !== undefined) project.status = payload.status;
  if (payload.startDate !== undefined) project.startDate = new Date(payload.startDate);
  if (payload.endDate !== undefined) project.endDate = new Date(payload.endDate);

  if (project.endDate < project.startDate) {
    throw new ApiError(400, 'End date must be on or after the start date');
  }

  if (payload.projectManager !== undefined) {
    if (actor.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'Only administrators can reassign the project manager');
    }
    const pmUser = await User.findOne({ _id: payload.projectManager, isActive: true });
    if (!pmUser || ![ROLES.ADMIN, ROLES.PROJECT_MANAGER].includes(pmUser.role)) {
      throw new ApiError(400, 'Invalid project manager selection');
    }
    project.projectManager = pmUser._id;
  }

  if (payload.members !== undefined) {
    const memberIds = Array.isArray(payload.members) ? payload.members : [];
    project.members = await validateActiveUsers(
      [...memberIds, project.projectManager],
      'Member'
    );
  } else {
    // Ensure PM stays listed in members if PM was changed
    const currentIds = project.members.map((id) => id.toString());
    if (!currentIds.includes(project.projectManager.toString())) {
      project.members.push(project.projectManager);
    }
  }

  await project.save();

  await logActivity({
    project: project._id,
    actor: actor._id,
    action: 'PROJECT_UPDATED',
    entityType: 'Project',
    entityId: project._id,
    summary: `${actor.name} updated project "${project.name}" (${project.projectKey})`,
    metadata: { status: project.status },
  });

  return Project.findById(project._id).populate(POPULATE_FIELDS);
}

async function deleteProject(projectId, actor) {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const Task = mongoose.models.Task;
  const Bug = mongoose.models.Bug;

  const [taskCount, bugCount] = await Promise.all([
    Task ? Task.countDocuments({ project: project._id }) : 0,
    Bug ? Bug.countDocuments({ project: project._id }) : 0,
  ]);

  if (taskCount > 0 || bugCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete project with existing records (${taskCount} task(s), ${bugCount} bug(s)). Archive the project or remove linked records first.`
    );
  }

  await Project.findByIdAndDelete(project._id);

  await logActivity({
    project: null,
    actor: actor._id,
    action: 'PROJECT_DELETED',
    entityType: 'Project',
    entityId: project._id,
    summary: `${actor.name} deleted project "${project.name}" (${project.projectKey})`,
    metadata: { projectKey: project.projectKey },
  });

  return { deletedId: project._id, projectKey: project.projectKey };
}

module.exports = {
  createProject,
  listProjects,
  getProjectById,
  updateProject,
  deleteProject,
  recalculateProjectProgress,
};
