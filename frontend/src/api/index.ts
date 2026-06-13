import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export default api;

// Auth
export const authApi = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
};

// Students
export const studentsApi = {
  getMe: () => api.get('/students/me'),
  getProfile: (id: number) => api.get(`/students/${id}`),
  addSkill: (data: { skill_id?: number; name?: string; description?: string }) =>
    api.post('/students/me/skills', data),
  removeSkill: (skillId: number) => api.delete(`/students/me/skills/${skillId}`),
};

// Tasks
export const tasksApi = {
  getPublic: (params?: any) => api.get('/tasks/public', { params }),
  getMyCreated: (params?: any) => api.get('/tasks/my/created', { params }),
  getMyExecutor: (params?: any) => api.get('/tasks/my/executor', { params }),
  getById: (id: number) => api.get(`/tasks/${id}`),
  create: (data: any) => api.post('/tasks', data),
  update: (id: number, data: any) => api.put(`/tasks/${id}`, data),
  publish: (id: number) => api.patch(`/tasks/${id}/publish`),
  delete: (id: number) => api.delete(`/tasks/${id}`),
  changeStatus: (id: number, data: any) => api.patch(`/tasks/${id}/status`, data),
  chooseExecutor: (id: number, executor_id: number) =>
    api.patch(`/tasks/${id}/executor`, { executor_id }),
  leaveReview: (id: number, data: any) => api.post(`/tasks/${id}/review`, data),
};

// Responses
export const responsesApi = {
  getForTask: (taskId: number) => api.get(`/tasks/${taskId}/responses`),
  create: (taskId: number, comment_text: string) =>
    api.post(`/tasks/${taskId}/responses`, { comment_text }),
  withdraw: (id: number) => api.patch(`/responses/${id}/withdraw`),
};

// Comments
export const commentsApi = {
  getForTask: (taskId: number) => api.get(`/tasks/${taskId}/comments`),
  create: (taskId: number, data: any) => api.post(`/tasks/${taskId}/comments`, data),
  delete: (id: number) => api.delete(`/comments/${id}`),
  pin: (id: number, pin: boolean) => api.patch(`/comments/${id}/pin`, { pin }),
};

// Catalog
export const catalogApi = {
  getSkills: () => api.get('/skills'),
  getCategories: () => api.get('/categories'),
};
