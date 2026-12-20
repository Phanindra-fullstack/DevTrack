import api from './api';

export const bugService = {
  list: (params) => api.get('/bugs', { params }).then((res) => res.data),
  getById: (id) => api.get(`/bugs/${id}`).then((res) => res.data),
  create: (payload) => api.post('/bugs', payload).then((res) => res.data),
  update: (id, payload) => api.patch(`/bugs/${id}`, payload).then((res) => res.data),
  remove: (id) => api.delete(`/bugs/${id}`).then((res) => res.data),
};
