const express = require('express');
const bugController = require('../controllers/bug.controller');
const authMiddleware = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validateMiddleware = require('../middleware/validate.middleware');
const {
  bugIdParamValidator,
  createBugValidator,
  updateBugValidator,
} = require('../validators/bug.validator');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authMiddleware);

router.post('/', createBugValidator, validateMiddleware, bugController.createBug);
router.get('/', bugController.getBugs);
router.get('/:id', bugIdParamValidator, validateMiddleware, bugController.getBugById);
router.patch('/:id', updateBugValidator, validateMiddleware, bugController.updateBug);
router.delete(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.PROJECT_MANAGER),
  bugIdParamValidator,
  validateMiddleware,
  bugController.deleteBug
);

module.exports = router;
