export const ROLES = {
  ADMIN: 'Admin',
  PROJECT_MANAGER: 'Project Manager',
  DEVELOPER: 'Developer',
};

export const ROLE_VALUES = Object.values(ROLES);

export const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Archived'];

export const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];

export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const BUG_STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

export const BUG_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

export const STATUS_COLORS = {
  // Projects
  Planning: 'bg-slate-100 text-slate-700 border-slate-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Hold': 'bg-amber-50 text-amber-700 border-amber-200',
  Archived: 'bg-slate-200 text-slate-600 border-slate-300',
  // Tasks
  'To Do': 'bg-slate-100 text-slate-700 border-slate-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  'In Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  // Bugs
  Open: 'bg-rose-50 text-rose-700 border-rose-200',
  Assigned: 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const PRIORITY_COLORS = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Critical: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const ROLE_COLORS = {
  Admin: 'bg-purple-50 text-purple-700 border-purple-200',
  'Project Manager': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Developer: 'bg-teal-50 text-teal-700 border-teal-200',
};
