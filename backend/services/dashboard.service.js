const Project = require('../models/Project');
const Task = require('../models/Task');
const Bug = require('../models/Bug');
const Activity = require('../models/Activity');
const { ROLES, TASK_STATUSES } = require('../utils/constants');
const { buildProjectAccessFilter } = require('../utils/accessControl');

async function getDashboardSummary(user) {
  const isAdmin = user.role === ROLES.ADMIN;
  const projectFilter = buildProjectAccessFilter(user);

  const accessibleProjects = await Project.find(projectFilter).select('_id status');
  const projectIds = accessibleProjects.map((p) => p._id);

  const totalProjects = accessibleProjects.length;
  const activeProjects = accessibleProjects.filter((p) => p.status === 'Active').length;

  const taskScope = isAdmin
    ? {}
    : user.role === ROLES.DEVELOPER
      ? { assignee: user._id }
      : { project: { $in: projectIds } };

  const bugScope = isAdmin ? {} : { project: { $in: projectIds } };
  const activityScope = isAdmin ? {} : { project: { $in: projectIds } };

  const now = new Date();

  const [
    statusAggregation,
    overdueTasks,
    openBugs,
    criticalBugs,
    overdueTaskList,
    recentActivities,
  ] = await Promise.all([
    Task.aggregate([
      { $match: taskScope },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.countDocuments({
      ...taskScope,
      status: { $ne: 'Completed' },
      dueDate: { $lt: now },
    }),
    Bug.countDocuments({
      ...bugScope,
      status: { $in: ['Open', 'Assigned', 'In Progress'] },
    }),
    Bug.countDocuments({
      ...bugScope,
      severity: 'Critical',
      status: { $in: ['Open', 'Assigned', 'In Progress'] },
    }),
    Task.find({
      ...taskScope,
      status: { $ne: 'Completed' },
      dueDate: { $lt: now },
    })
      .populate('project', 'name projectKey')
      .populate('assignee', 'name email')
      .sort({ dueDate: 1 })
      .limit(5),
    Activity.find(activityScope)
      .populate('actor', 'name role')
      .populate('project', 'name projectKey')
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  const countsByStatus = {};
  for (const status of TASK_STATUSES) {
    countsByStatus[status] = 0;
  }
  for (const row of statusAggregation) {
    countsByStatus[row._id] = row.count;
  }

  const totalTasks = Object.values(countsByStatus).reduce((sum, n) => sum + n, 0);
  const pendingTasks = countsByStatus['To Do'];
  const inProgressTasks = countsByStatus['In Progress'];
  const inReviewTasks = countsByStatus['In Review'];
  const completedTasks = countsByStatus.Completed;

  const taskStatusDistribution = TASK_STATUSES.map((status) => ({
    status,
    count: countsByStatus[status],
  }));

  return {
    metrics: {
      totalProjects,
      activeProjects,
      totalTasks,
      pendingTasks,
      inProgressTasks,
      inReviewTasks,
      completedTasks,
      overdueTasks,
      openBugs,
      criticalBugs,
    },
    taskStatusDistribution,
    overdueTaskList,
    recentActivities,
  };
}

module.exports = { getDashboardSummary };
