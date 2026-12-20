const express = require('express');
const taskController = require('../controllers/task.controller');
const authMiddleware = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validateMiddleware = require('../middleware/validate.middleware');
const {
  taskIdParamValidator,
  createTaskValidator,
  updateTaskValidator,
} = require('../validators/task.validator');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authMiddleware);

router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.PROJECT_MANAGER),
  createTaskValidator,
  validateMiddleware,
  taskController.createTask
);

router.get('/', taskController.getTasks);

router.get('/:id', taskIdParamValidator, validateMiddleware, taskController.getTaskById);

// Developers can call PATCH on their own assigned tasks (service enforces field limits)
router.patch('/:id', updateTaskValidator, validateMiddleware, taskController.updateTask);

router.delete(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.PROJECT_MANAGER),
  taskIdParamValidator,
  validateMiddleware,
  taskController.deleteTask
);

module.exports = router;
