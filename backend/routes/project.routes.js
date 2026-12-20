const express = require('express');
const projectController = require('../controllers/project.controller');
const authMiddleware = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validateMiddleware = require('../middleware/validate.middleware');
const {
  projectIdParamValidator,
  createProjectValidator,
  updateProjectValidator,
} = require('../validators/project.validator');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authMiddleware);

router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.PROJECT_MANAGER),
  createProjectValidator,
  validateMiddleware,
  projectController.createProject
);

router.get('/', projectController.getProjects);

router.get(
  '/:id',
  projectIdParamValidator,
  validateMiddleware,
  projectController.getProjectById
);

router.patch(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.PROJECT_MANAGER),
  updateProjectValidator,
  validateMiddleware,
  projectController.updateProject
);

router.delete(
  '/:id',
  authorizeRoles(ROLES.ADMIN),
  projectIdParamValidator,
  validateMiddleware,
  projectController.deleteProject
);

module.exports = router;
