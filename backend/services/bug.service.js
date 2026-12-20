const mongoose = require('mongoose');
const Bug = require('../models/Bug');
const Project = require('../models/Project');
const Task = require('../models/Task');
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

const POPULATE_FIELDS = [
  { path: 'project', select: 'name projectKey status projectManager members' },
  { path: 'linkedTask', select: 'taskKey title status' },
  { path: 'reportedBy', select: 'name email role' },
  { path: 'assignedTo', select: 'name email role jobTitle' },
];

async function getAccessibleProjectIds(user) {
  if (user.role === ROLES.ADMIN) return null;
  const projects = await Project.find(buildProjectAccessFilter(user)).select('_id');
  return projects.map((p) => p._id);
}

async function createBug(payload, actor) {
  const project = await Project.findById(payload.project);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  if (!canViewProject(project, actor)) {
    throw new ApiError(403, 'You must belong to this project to report a bug');
  }

  let linkedTaskId = null;
  if (payload.linkedTask) {
    const task = await Task.findById(payload.linkedTask);
    if (!task || task.project.toString() !== project._id.toString()) {
      throw new ApiError(400, 'Linked task must belong to the same project');
    }
    linkedTaskId = task._id;
  }

  let assignedToId = null;
  let initialStatus = 'Open';

  if (payload.assignedTo) {
    if (!canManageProject(project, actor)) {
      throw new ApiError(403, 'Only admins or the project manager can assign bugs');
    }
    const assignee = await User.findOne({ _id: payload.assignedTo, isActive: true });
    if (!assignee || !isProjectMember(project, assignee)) {
      throw new ApiError(400, 'Assigned user must be an active member of this project');
    }
    assignedToId = assignee._id;
    initialStatus = 'Assigned';
  }

  const bugKey = await getNextKey('BUG');

  const bug = await Bug.create({
    bugKey,
    project: project._id,
    linkedTask: linkedTaskId,
    title: payload.title,
    description: payload.description,
    severity: payload.severity || 'Medium',
    status: initialStatus,
    reportedBy: actor._id,
    assignedTo: assignedToId,
    reportedDate: new Date(),
  });

  await logActivity({
    project: project._id,
    actor: actor._id,
    action: 'BUG_REPORTED',
    entityType: 'Bug',
    entityId: bug._id,
    summary: `${actor.name} reported bug ${bug.bugKey} "${bug.title}" (${bug.severity})`,
    metadata: { bugKey: bug.bugKey, severity: bug.severity },
  });

  return Bug.findById(bug._id).populate(POPULATE_FIELDS);
}

async function listBugs(query = {}, user) {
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
      throw new ApiError(403, 'You do not have access to bugs in this project');
    }
    filter.project = query.project;
  } else if (accessibleProjectIds !== null) {
    filter.project = { $in: accessibleProjectIds };
  }

  if (query.status) filter.status = query.status;
  if (query.severity) filter.severity = query.severity;

  if (query.assignedTo) {
    if (query.assignedTo === 'me') {
      filter.assignedTo = user._id;
    } else if (mongoose.Types.ObjectId.isValid(query.assignedTo)) {
      filter.assignedTo = query.assignedTo;
    } else {
      throw new ApiError(400, 'Invalid assignedTo filter ID');
    }
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { bugKey: regex }];
  }

  const allowedSorts = {
    reportedDate: 'reportedDate',
    createdAt: 'createdAt',
    severity: 'severity',
    status: 'status',
  };
  const sortField = allowedSorts[query.sortBy] || 'reportedDate';
  const sortOrder = query.order === 'asc' ? 1 : -1;

  const [bugs, total] = await Promise.all([
    Bug.find(filter)
      .populate(POPULATE_FIELDS)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit),
    Bug.countDocuments(filter),
  ]);

  return {
    bugs,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

async function getBugById(bugId, user) {
  const bug = await Bug.findById(bugId).populate(POPULATE_FIELDS);
  if (!bug) {
    throw new ApiError(404, 'Bug not found');
  }

  if (!canViewProject(bug.project, user)) {
    throw new ApiError(403, 'You do not have access to this bug');
  }

  return bug;
}

async function updateBug(bugId, payload, actor) {
  const bug = await Bug.findById(bugId);
  if (!bug) {
    throw new ApiError(404, 'Bug not found');
  }

  const project = await Project.findById(bug.project);
  if (!project) {
    throw new ApiError(404, 'Parent project not found');
  }

  const isManager = canManageProject(project, actor);
  const isAssignee = bug.assignedTo && extractId(bug.assignedTo) === actor._id.toString();

  if (!isManager && !isAssignee) {
    throw new ApiError(403, 'You do not have permission to update this bug');
  }

  if (!isManager) {
    const disallowed = ['title', 'description', 'severity', 'assignedTo'];
    const attempted = disallowed.filter((f) => payload[f] !== undefined);
    if (attempted.length > 0) {
      throw new ApiError(
        403,
        `Developers can only update bug status and resolution notes (blocked: ${attempted.join(', ')})`
      );
    }
    if (payload.status === 'Closed') {
      throw new ApiError(403, 'Only admins or project managers can close bugs');
    }
  }

  const previousStatus = bug.status;
  const previousAssignee = bug.assignedTo ? extractId(bug.assignedTo) : null;
  let assignedUserName = null;

  if (payload.title !== undefined) bug.title = payload.title;
  if (payload.description !== undefined) bug.description = payload.description;
  if (payload.severity !== undefined) bug.severity = payload.severity;
  if (payload.resolutionNotes !== undefined) bug.resolutionNotes = payload.resolutionNotes;

  if (payload.assignedTo !== undefined) {
    if (!payload.assignedTo) {
      bug.assignedTo = null;
    } else {
      const assignee = await User.findOne({ _id: payload.assignedTo, isActive: true });
      if (!assignee || !isProjectMember(project, assignee)) {
        throw new ApiError(400, 'Assigned user must be an active member of this project');
      }
      if (assignee._id.toString() !== previousAssignee) {
        assignedUserName = assignee.name;
      }
      bug.assignedTo = assignee._id;
      if (bug.status === 'Open' && payload.status === undefined) {
        bug.status = 'Assigned';
      }
    }
  }

  if (payload.status !== undefined) {
    bug.status = payload.status;
    if (payload.status === 'Resolved' && !bug.resolvedAt) {
      bug.resolvedAt = new Date();
    } else if (['Open', 'Assigned', 'In Progress'].includes(payload.status)) {
      bug.resolvedAt = null;
    }
  }

  await bug.save();

  if (payload.status === 'Resolved' && previousStatus !== 'Resolved') {
    await logActivity({
      project: project._id,
      actor: actor._id,
      action: 'BUG_RESOLVED',
      entityType: 'Bug',
      entityId: bug._id,
      summary: `${actor.name} resolved bug ${bug.bugKey} "${bug.title}"`,
      metadata: { bugKey: bug.bugKey, resolutionNotes: bug.resolutionNotes },
    });
  } else if (payload.status !== undefined && payload.status !== previousStatus) {
    await logActivity({
      project: project._id,
      actor: actor._id,
      action: 'BUG_STATUS_CHANGED',
      entityType: 'Bug',
      entityId: bug._id,
      summary: `${actor.name} changed bug ${bug.bugKey} from "${previousStatus}" to "${bug.status}"`,
      metadata: { bugKey: bug.bugKey, from: previousStatus, to: bug.status },
    });
  } else if (assignedUserName) {
    await logActivity({
      project: project._id,
      actor: actor._id,
      action: 'BUG_ASSIGNED',
      entityType: 'Bug',
      entityId: bug._id,
      summary: `${actor.name} assigned bug ${bug.bugKey} to ${assignedUserName}`,
      metadata: { bugKey: bug.bugKey, assignedTo: bug.assignedTo },
    });
  }

  return Bug.findById(bug._id).populate(POPULATE_FIELDS);
}

async function deleteBug(bugId, actor) {
  const bug = await Bug.findById(bugId);
  if (!bug) {
    throw new ApiError(404, 'Bug not found');
  }

  const project = await Project.findById(bug.project);
  if (!project || !canManageProject(project, actor)) {
    throw new ApiError(403, 'You do not have permission to delete this bug');
  }

  await Bug.findByIdAndDelete(bug._id);

  await logActivity({
    project: project._id,
    actor: actor._id,
    action: 'BUG_DELETED',
    entityType: 'Bug',
    entityId: bug._id,
    summary: `${actor.name} deleted bug ${bug.bugKey} "${bug.title}"`,
    metadata: { bugKey: bug.bugKey },
  });

  return { deletedId: bug._id, bugKey: bug.bugKey };
}

module.exports = {
  createBug,
  listBugs,
  getBugById,
  updateBug,
  deleteBug,
};
