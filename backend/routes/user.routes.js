const express = require('express');
const userController = require('../controllers/user.controller');
const authMiddleware = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validateMiddleware = require('../middleware/validate.middleware');
const { userIdParamValidator, updateUserValidator } = require('../validators/user.validator');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authMiddleware);

router.get('/', authorizeRoles(ROLES.ADMIN, ROLES.PROJECT_MANAGER), userController.getUsers);
router.get('/:id', userIdParamValidator, validateMiddleware, userController.getUserById);
router.patch('/:id', updateUserValidator, validateMiddleware, userController.updateUser);
router.delete(
  '/:id',
  authorizeRoles(ROLES.ADMIN),
  userIdParamValidator,
  validateMiddleware,
  userController.deleteUser
);

module.exports = router;
