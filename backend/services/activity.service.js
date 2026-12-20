const mongoose = require('mongoose');
const Activity = require('../models/Activity');
const Project = require('../models/Project');
const { ROLES } = require('../utils/constants');
const ApiError = require('../utils/ApiError');
const { buildProjectAccessFilter } = require('../utils/accessControl');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function logActivity({
  project = null,
  actor,
  action,
  entityType,
  entityId,
  summary,
  metadata = {},
}) {
  try {
    return await Activity.create({
      project,
      actor,
      action,
      entityType,
      entityId,
      summary,
      metadata,
    });
  } catch (error) {
    // Log silently so audit logging never crashes an already-committed primary write
    console.error('Activity log failed:', error.message);
    return null;
  }
}

async function listActivities(query = {}, user) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};

  if (user.role !== ROLES.ADMIN) {
    const projects = await Project.find(buildProjectAccessFilter(user)).select('_id');
    const accessibleIds = projects.map((p) => p._id);

    if (query.project) {
      if (!mongoose.Types.ObjectId.isValid(query.project)) {
        throw new ApiError(400, 'Invalid project filter ID');
      }
      if (!accessibleIds.some((id) => id.toString() === query.project)) {
        throw new ApiError(403, 'You do not have access to activities for this project');
      }
      filter.project = query.project;
    } else {
      filter.project = { $in: accessibleIds };
    }
  } else if (query.project) {
    if (!mongoose.Types.ObjectId.isValid(query.project)) {
      throw new ApiError(400, 'Invalid project filter ID');
    }
    filter.project = query.project;
  }

  if (query.entityType) {
    filter.entityType = query.entityType;
  }

  if (query.action) {
    filter.action = query.action;
  }

  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .populate('actor', 'name email role')
      .populate('project', 'name projectKey')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Activity.countDocuments(filter),
  ]);

  return {
    activities,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

module.exports = { logActivity, listActivities };
