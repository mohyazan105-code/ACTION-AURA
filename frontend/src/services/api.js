import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aura_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('aura_token');
      localStorage.removeItem('aura_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  login:    (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me:       ()     => api.get('/auth/me'),
};

// ── Clients ───────────────────────────────────────────────────────────────────
export const clientsAPI = {
  list:   (params) => api.get('/clients', { params }),
  get:    (id)     => api.get(`/clients/${id}`),
  create: (data)   => api.post('/clients', data),
  update: (id, data) => api.put(`/clients/${id}`, data),
  delete: (id)     => api.delete(`/clients/${id}`),
};

// ── Invoices ──────────────────────────────────────────────────────────────────
export const invoicesAPI = {
  list:   (params) => api.get('/invoices', { params }),
  get:    (id)     => api.get(`/invoices/${id}`),
  create: (data)   => api.post('/invoices', data),
  update: (id, data) => api.put(`/invoices/${id}`, data),
  delete: (id)     => api.delete(`/invoices/${id}`),
};

// ── Users ─────────────────────────────────────────────────────────────────────
export const usersAPI = {
  list:   ()       => api.get('/users'),
  get:    (id)     => api.get(`/users/${id}`),
  create: (data)   => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id)     => api.delete(`/users/${id}`),
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardAPI = {
  get: () => api.get('/dashboard'),
};

// ── AI Chat ───────────────────────────────────────────────────────────────────
export const aiAPI = {
  chat: (message, conversationHistory) =>
    api.post('/ai/chat', { message, conversationHistory }),
};

export default api;
