import api from './api';

export const commentService = {
  listByTask: (taskId) => api.get(`/comments/${taskId}`).then((res) => res.data),
  create: (payload) => api.post('/comments', payload).then((res) => res.data),
};
