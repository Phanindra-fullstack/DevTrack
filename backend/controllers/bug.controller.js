const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const bugService = require('../services/bug.service');

const createBug = asyncHandler(async (req, res) => {
  const bug = await bugService.createBug(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Bug reported successfully',
    data: { bug },
  });
});

const getBugs = asyncHandler(async (req, res) => {
  const { bugs, pagination } = await bugService.listBugs(req.query, req.user);
  return sendSuccess(res, {
    message: 'Bugs fetched successfully',
    data: { bugs },
    pagination,
  });
});

const getBugById = asyncHandler(async (req, res) => {
  const bug = await bugService.getBugById(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'Bug fetched successfully',
    data: { bug },
  });
});

const updateBug = asyncHandler(async (req, res) => {
  const bug = await bugService.updateBug(req.params.id, req.body, req.user);
  return sendSuccess(res, {
    message: 'Bug updated successfully',
    data: { bug },
  });
});

const deleteBug = asyncHandler(async (req, res) => {
  const result = await bugService.deleteBug(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'Bug deleted successfully',
    data: result,
  });
});

module.exports = {
  createBug,
  getBugs,
  getBugById,
  updateBug,
  deleteBug,
};
