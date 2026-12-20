const Comment = require('../models/Comment');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const { canViewProject } = require('../utils/accessControl');
const { logActivity } = require('./activity.service');

async function addComment({ task: taskId, content }, actor) {
  const task = await Task.findById(taskId).populate('project', 'name projectKey projectManager members createdBy');
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (!canViewProject(task.project, actor)) {
    throw new ApiError(403, 'You do not have access to comment on this task');
  }

  const comment = await Comment.create({
    task: task._id,
    author: actor._id,
    content,
  });

  await logActivity({
    project: task.project._id,
    actor: actor._id,
    action: 'COMMENT_ADDED',
    entityType: 'Comment',
    entityId: comment._id,
    summary: `${actor.name} commented on ${task.taskKey}`,
    metadata: { taskId: task._id, taskKey: task.taskKey },
  });

  return Comment.findById(comment._id).populate('author', 'name email role jobTitle');
}

async function listCommentsByTask(taskId, user) {
  const task = await Task.findById(taskId).populate('project', 'projectManager members createdBy');
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (!canViewProject(task.project, user)) {
    throw new ApiError(403, 'You do not have access to view comments for this task');
  }

  return Comment.find({ task: task._id })
    .populate('author', 'name email role jobTitle')
    .sort({ createdAt: 1 });
}

module.exports = { addComment, listCommentsByTask };
