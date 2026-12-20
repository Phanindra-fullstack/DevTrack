const { body, param } = require('express-validator');
const { PROJECT_STATUSES } = require('../utils/constants');

const projectIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid project ID'),
];

const createProjectValidator = [
  body('projectKey')
    .trim()
    .notEmpty()
    .withMessage('Project key is required')
    .matches(/^[A-Za-z0-9]{2,10}$/)
    .withMessage('Project key must be 2-10 letters or numbers'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Project name is required')
    .isLength({ min: 3, max: 120 })
    .withMessage('Project name must be between 3 and 120 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}`),
  body('startDate')
    .notEmpty()
    .withMessage('Start date is required')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  body('endDate')
    .notEmpty()
    .withMessage('End date is required')
    .isISO8601()
    .withMessage('End date must be a valid date')
    .custom((value, { req }) => {
      if (req.body.startDate && new Date(value) < new Date(req.body.startDate)) {
        throw new Error('End date must be on or after the start date');
      }
      return true;
    }),
  body('projectManager')
    .optional()
    .isMongoId()
    .withMessage('Invalid project manager ID'),
  body('members')
    .optional()
    .isArray()
    .withMessage('Members must be an array of user IDs'),
  body('members.*')
    .optional()
    .isMongoId()
    .withMessage('Each member must be a valid user ID'),
];

const updateProjectValidator = [
  param('id').isMongoId().withMessage('Invalid project ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Project name must be between 3 and 120 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}`),
  body('startDate').optional().isISO8601().withMessage('Start date must be a valid date'),
  body('endDate').optional().isISO8601().withMessage('End date must be a valid date'),
  body('projectManager')
    .optional()
    .isMongoId()
    .withMessage('Invalid project manager ID'),
  body('members')
    .optional()
    .isArray()
    .withMessage('Members must be an array of user IDs'),
  body('members.*')
    .optional()
    .isMongoId()
    .withMessage('Each member must be a valid user ID'),
];

module.exports = {
  projectIdParamValidator,
  createProjectValidator,
  updateProjectValidator,
};
