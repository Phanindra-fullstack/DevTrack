const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const dashboardService = require('../services/dashboard.service');

const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getDashboardSummary(req.user);
  return sendSuccess(res, {
    message: 'Dashboard summary fetched successfully',
    data: summary,
  });
});

module.exports = { getSummary };
