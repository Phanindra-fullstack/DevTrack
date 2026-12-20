const mongoose = require('mongoose');
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const { ROLES } = require('../utils/constants');
const ApiError = require('../utils/ApiError');
const {
  buildProjectAccessFilter,
  canViewProject,
  canManageProject,
  isProjectMember,
  extractId,
} = require('../utils/accessControl');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');
const { getNextKey } = require('../utils/keyGenerator');
const { logActivity } = require('./activity.service');
const { recalculateProjectProgress } = require('./project.service');

const POPULATE_FIELDS = [
  { path: 'project', select: 'name projectKey status projectManager members' },
  { path: 'assignee', select: 'name email role jobTitle' },
  { path: 'createdBy', select: 'name email role' },
];

async function getAccessibleProjectIds(user) {
  if (user.role === ROLES.ADMIN) return null; // null means unrestricted
  const projects = await Project.find(buildProjectAccessFilter(user)).select('_id');
  return projects.map((p) => p._id);
}

async function createTask(payload, actor) {
  const project = await Project.findById(payload.project);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  if (!canManageProject(project, actor)) {
    throw new ApiError(403, 'You do not have permission to create tasks in this project');
  }

  const assignee = await User.findOne({ _id: payload.assignee, isActive: true });
  if (!assignee) {
    throw new ApiError(400, 'Assigned user does not exist or is inactive');
  }

  if (!isProjectMember(project, assignee)) {
    throw new ApiError(400, 'Assignee must be added as a member of this project first');
  }

  const status = payload.status || 'To Do';
  const progress = status === 'Completed' ? 100 : payload.progress ?? 0;
  const taskKey = await getNextKey(project.projectKey);

  const task = await Task.create({
    taskKey,
    project: project._id,
    title: payload.title,
    description: payload.description || '',
    status,
    priority: payload.priority || 'Medium',
    progress,
    dueDate: new Date(payload.dueDate),
    assignee: assignee._id,
    createdBy: actor._id,
  });

  await recalculateProjectProgress(project._id);

  await logActivity({
    project: project._id,
    actor: actor._id,
    action: 'TASK_CREATED',
    entityType: 'Task',
    entityId: task._id,
    summary: `${actor.name} created task ${task.taskKey} "${task.title}" assigned to ${assignee.name}`,
    metadata: { taskKey: task.taskKey, priority: task.priority, assignee: assignee._id },
  });

  return Task.findById(task._id).populate(POPULATE_FIELDS);
}

async function listTasks(query = {}, user) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 100 });
  const filter = {};

  const accessibleProjectIds = await getAccessibleProjectIds(user);

  if (query.project) {
    if (!mongoose.Types.ObjectId.isValid(query.project)) {
      throw new ApiError(400, 'Invalid project filter ID');
    }
    if (
      accessibleProjectIds !== null &&
      !accessibleProjectIds.some((id) => id.toString() === query.project)
    ) {
      throw new ApiError(403, 'You do not have access to tasks in this project');
    }
    filter.project = query.project;
  } else if (accessibleProjectIds !== null) {
    filter.project = { $in: accessibleProjectIds };
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.priority) {
    filter.priority = query.priority;
  }

  if (query.assignee) {
    if (query.assignee === 'me') {
      filter.assignee = user._id;
    } else if (mongoose.Types.ObjectId.isValid(query.assignee)) {
      filter.assignee = query.assignee;
    } else {
      throw new ApiError(400, 'Invalid assignee filter ID');
    }
  }

  if (query.overdue === 'true') {
    filter.dueDate = { $lt: new Date() };
    filter.status = filter.status || { $ne: 'Completed' };
  } else if (query.dueBefore || query.dueAfter) {
    filter.dueDate = {};
    if (query.dueAfter) filter.dueDate.$gte = new Date(query.dueAfter);
    if (query.dueBefore) filter.dueDate.$lte = new Date(query.dueBefore);
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { taskKey: regex }];
  }

  const allowedSorts = {
    createdAt: 'createdAt',
    dueDate: 'dueDate',
    priority: 'priority',
    progress: 'progress',
    status: 'status',
  };
  const sortField = allowedSorts[query.sortBy] || 'createdAt';
  const sortOrder = query.order === 'asc' ? 1 : -1;

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate(POPULATE_FIELDS)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  return {
    tasks,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

async function getTaskById(taskId, user) {
  const task = await Task.findById(taskId).populate(POPULATE_FIELDS);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (!canViewProject(task.project, user)) {
    throw new ApiError(403, 'You do not have access to this task');
  }

  return task;
}

async function updateTask(taskId, payload, actor) {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const project = await Project.findById(task.project);
  if (!project) {
    throw new ApiError(404, 'Parent project not found');
  }

  const isManager = canManageProject(project, actor);
  const isAssignee = extractId(task.assignee) === actor._id.toString();

  if (!isManager && !isAssignee) {
    throw new ApiError(403, 'You do not have permission to update this task');
  }

  // Developers who are assigned can update ONLY status and progress
  if (!isManager) {
    const disallowedFields = ['title', 'description', 'priority', 'dueDate', 'assignee'];
    const attemptedRestricted = disallowedFields.filter((f) => payload[f] !== undefined);
    if (attemptedRestricted.length > 0) {
      throw new ApiError(
        403,
        `Developers can only update task status and progress (blocked: ${attemptedRestricted.join(', ')})`
      );
    }
  }

  const previousStatus = task.status;
  const previousAssignee = extractId(task.assignee);
  let assigneeChangedName = null;

  if (payload.title !== undefined) task.title = payload.title;
  if (payload.description !== undefined) task.description = payload.description;
  if (payload.priority !== undefined) task.priority = payload.priority;
  if (payload.dueDate !== undefined) task.dueDate = new Date(payload.dueDate);

  if (payload.assignee !== undefined && payload.assignee !== previousAssignee) {
    const newAssignee = await User.findOne({ _id: payload.assignee, isActive: true });
    if (!newAssignee) {
      throw new ApiError(400, 'New assignee does not exist or is inactive');
    }
    if (!isProjectMember(project, newAssignee)) {
      throw new ApiError(400, 'New assignee must be a member of this project');
    }
    task.assignee = newAssignee._id;
    assigneeChangedName = newAssignee.name;
  }

  if (payload.status !== undefined) {
    task.status = payload.status;
    if (payload.status === 'Completed') {
      task.progress = 100;
    } else if (payload.progress === undefined && task.progress === 100) {
      task.progress = 75;
    }
  }

  if (payload.progress !== undefined && task.status !== 'Completed') {
    task.progress = payload.progress;
  }

  await task.save();
  await recalculateProjectProgress(project._id);

  if (payload.status !== undefined && payload.status !== previousStatus) {
    await logActivity({
      project: project._id,
      actor: actor._id,
      action: 'TASK_STATUS_CHANGED',
      entityType: 'Task',
      entityId: task._id,
      summary: `${actor.name} moved ${task.taskKey} from "${previousStatus}" to "${task.status}"`,
      metadata: { taskKey: task.taskKey, from: previousStatus, to: task.status },
    });
  } else if (assigneeChangedName) {
    await logActivity({
      project: project._id,
      actor: actor._id,
      action: 'TASK_ASSIGNED',
      entityType: 'Task',
      entityId: task._id,
      summary: `${actor.name} reassigned ${task.taskKey} to ${assigneeChangedName}`,
      metadata: { taskKey: task.taskKey, assignee: task.assignee },
    });
  } else {
    await logActivity({
      project: project._id,
      actor: actor._id,
      action: 'TASK_UPDATED',
      entityType: 'Task',
      entityId: task._id,
      summary: `${actor.name} updated task ${task.taskKey} "${task.title}"`,
      metadata: { taskKey: task.taskKey },
    });
  }

  return Task.findById(task._id).populate(POPULATE_FIELDS);
}

async function deleteTask(taskId, actor) {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const project = await Project.findById(task.project);
  if (!project || !canManageProject(project, actor)) {
    throw new ApiError(403, 'You do not have permission to delete this task');
  }

  const Comment = mongoose.models.Comment;
  if (Comment) {
    await Comment.deleteMany({ task: task._id });
  }

  await Task.findByIdAndDelete(task._id);
  await recalculateProjectProgress(project._id);

  await logActivity({
    project: project._id,
    actor: actor._id,
    action: 'TASK_DELETED',
    entityType: 'Task',
    entityId: task._id,
    summary: `${actor.name} deleted task ${task.taskKey} "${task.title}"`,
    metadata: { taskKey: task.taskKey },
  });

  return { deletedId: task._id, taskKey: task.taskKey };
}

module.exports = {
  createTask,
  listTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
