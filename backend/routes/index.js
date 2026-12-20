const express = require('express');
const { getDBStatus } = require('../config/db');
const { sendSuccess } = require('../utils/apiResponse');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const projectRoutes = require('./project.routes');
const taskRoutes = require('./task.routes');
const bugRoutes = require('./bug.routes');
const commentRoutes = require('./comment.routes');
const activityRoutes = require('./activity.routes');
const dashboardRoutes = require('./dashboard.routes');

const router = express.Router();

// GET /api/health - Verify API and MongoDB connection status
router.get('/health', (req, res) => {
  sendSuccess(res, {
    message: 'DevTrack API is running',
    data: {
      status: 'ok',
      database: getDBStatus(),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/projects', projectRoutes);
router.use('/tasks', taskRoutes);
router.use('/bugs', bugRoutes);
router.use('/comments', commentRoutes);
router.use('/activities', activityRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
