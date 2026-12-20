const { body, param } = require('express-validator');
const { BUG_STATUSES, BUG_SEVERITIES } = require('../utils/constants');

const bugIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid bug ID'),
];

const createBugValidator = [
  body('project')
    .notEmpty()
    .withMessage('Project is required')
    .isMongoId()
    .withMessage('Invalid project ID'),
  body('linkedTask')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid linked task ID'),
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Bug title is required')
    .isLength({ min: 3, max: 150 })
    .withMessage('Bug title must be between 3 and 150 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Bug description is required')
    .isLength({ max: 3000 })
    .withMessage('Description cannot exceed 3000 characters'),
  body('severity')
    .optional()
    .isIn(BUG_SEVERITIES)
    .withMessage(`Severity must be one of: ${BUG_SEVERITIES.join(', ')}`),
  body('assignedTo')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid assignee ID'),
];

const updateBugValidator = [
  param('id').isMongoId().withMessage('Invalid bug ID'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Bug title must be between 3 and 150 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Description cannot exceed 3000 characters'),
  body('severity')
    .optional()
    .isIn(BUG_SEVERITIES)
    .withMessage(`Severity must be one of: ${BUG_SEVERITIES.join(', ')}`),
  body('status')
    .optional()
    .isIn(BUG_STATUSES)
    .withMessage(`Status must be one of: ${BUG_STATUSES.join(', ')}`),
  body('assignedTo')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid assignee ID'),
  body('resolutionNotes')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Resolution notes cannot exceed 2000 characters'),
];

module.exports = {
  bugIdParamValidator,
  createBugValidator,
  updateBugValidator,
};
