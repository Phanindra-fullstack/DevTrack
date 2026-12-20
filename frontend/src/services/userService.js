import api from './api';

export const userService = {
  list: (params) => api.get('/users', { params }).then((res) => res.data),
  getById: (id) => api.get(`/users/${id}`).then((res) => res.data),
  update: (id, payload) => api.patch(`/users/${id}`, payload).then((res) => res.data),
  deactivate: (id) => api.delete(`/users/${id}`).then((res) => res.data),
};
