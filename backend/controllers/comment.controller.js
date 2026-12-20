const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const commentService = require('../services/comment.service');

const createComment = asyncHandler(async (req, res) => {
  const comment = await commentService.addComment(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Comment added successfully',
    data: { comment },
  });
});

const getCommentsByTask = asyncHandler(async (req, res) => {
  const comments = await commentService.listCommentsByTask(req.params.taskId, req.user);
  return sendSuccess(res, {
    message: 'Comments fetched successfully',
    data: { comments },
  });
});

module.exports = { createComment, getCommentsByTask };
