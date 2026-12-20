const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const activityService = require('../services/activity.service');

const getActivities = asyncHandler(async (req, res) => {
  const { activities, pagination } = await activityService.listActivities(req.query, req.user);
  return sendSuccess(res, {
    message: 'Activities fetched successfully',
    data: { activities },
    pagination,
  });
});

module.exports = { getActivities };
