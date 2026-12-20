const express = require('express');
const activityController = require('../controllers/activity.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authMiddleware);
router.get('/', activityController.getActivities);

module.exports = router;
