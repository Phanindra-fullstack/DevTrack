import api from './api';

export const activityService = {
  list: (params) => api.get('/activities', { params }).then((res) => res.data),
};
