const ROLES = {
  ADMIN: 'Admin',
  PROJECT_MANAGER: 'Project Manager',
  DEVELOPER: 'Developer',
};

const ROLE_VALUES = Object.values(ROLES);

const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Archived'];

const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];

const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const BUG_STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

const BUG_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

const ACTIVITY_ACTIONS = [
  'PROJECT_CREATED',
  'PROJECT_UPDATED',
  'PROJECT_DELETED',
  'TASK_CREATED',
  'TASK_ASSIGNED',
  'TASK_STATUS_CHANGED',
  'TASK_UPDATED',
  'TASK_DELETED',
  'BUG_REPORTED',
  'BUG_ASSIGNED',
  'BUG_STATUS_CHANGED',
  'BUG_RESOLVED',
  'BUG_DELETED',
  'COMMENT_ADDED',
  'USER_UPDATED',
];

const ACTIVITY_ENTITY_TYPES = ['Project', 'Task', 'Bug', 'Comment', 'User'];

const AUTH_COOKIE_NAME = 'devtrack_token';

module.exports = {
  ROLES,
  ROLE_VALUES,
  PROJECT_STATUSES,
  TASK_STATUSES,
  TASK_PRIORITIES,
  BUG_STATUSES,
  BUG_SEVERITIES,
  ACTIVITY_ACTIONS,
  ACTIVITY_ENTITY_TYPES,
  AUTH_COOKIE_NAME,
};
