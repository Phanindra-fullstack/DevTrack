const express = require('express');
const commentController = require('../controllers/comment.controller');
const authMiddleware = require('../middleware/auth.middleware');
const validateMiddleware = require('../middleware/validate.middleware');
const {
  createCommentValidator,
  taskIdCommentParamValidator,
} = require('../validators/comment.validator');

const router = express.Router();

router.use(authMiddleware);

router.post('/', createCommentValidator, validateMiddleware, commentController.createComment);
router.get(
  '/:taskId',
  taskIdCommentParamValidator,
  validateMiddleware,
  commentController.getCommentsByTask
);

module.exports = router;
