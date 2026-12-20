const { body, param } = require('express-validator');

const createCommentValidator = [
  body('task')
    .notEmpty()
    .withMessage('Task ID is required')
    .isMongoId()
    .withMessage('Invalid task ID'),
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Comment content is required')
    .isLength({ min: 1, max: 2000 })
    .withMessage('Comment cannot exceed 2000 characters'),
];

const taskIdCommentParamValidator = [
  param('taskId').isMongoId().withMessage('Invalid task ID'),
];

module.exports = { createCommentValidator, taskIdCommentParamValidator };
