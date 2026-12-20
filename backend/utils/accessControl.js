const { ROLES } = require('./constants');

function extractId(ref) {
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  if (ref._id) return ref._id.toString();
  return ref.toString();
}

function buildProjectAccessFilter(user) {
  if (user.role === ROLES.ADMIN) {
    return {};
  }

  if (user.role === ROLES.PROJECT_MANAGER) {
    return {
      $or: [
        { projectManager: user._id },
        { createdBy: user._id },
        { members: user._id },
      ],
    };
  }

  return { members: user._id };
}

function isProjectMember(project, user) {
  const userId = extractId(user);
  if (extractId(project.projectManager) === userId) return true;
  if (extractId(project.createdBy) === userId) return true;
  return (project.members || []).some((m) => extractId(m) === userId);
}

function canViewProject(project, user) {
  if (user.role === ROLES.ADMIN) return true;
  return isProjectMember(project, user);
}

function canManageProject(project, user) {
  if (user.role === ROLES.ADMIN) return true;
  if (user.role === ROLES.PROJECT_MANAGER) {
    const userId = extractId(user);
    return (
      extractId(project.projectManager) === userId ||
      extractId(project.createdBy) === userId
    );
  }
  return false;
}

module.exports = {
  extractId,
  buildProjectAccessFilter,
  isProjectMember,
  canViewProject,
  canManageProject,
};
