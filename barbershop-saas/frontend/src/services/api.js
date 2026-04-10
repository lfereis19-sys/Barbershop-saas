import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor – attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor – handle token refresh
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(p => error ? p.reject(error) : p.resolve(token));
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        localStorage.clear();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        const { data } = await axios.post('/api/auth/refresh-token', { refreshToken });
        localStorage.setItem('accessToken', data.data.accessToken);
        localStorage.setItem('refreshToken', data.data.refreshToken);
        processQueue(null, data.data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return api(originalRequest);
      } catch (err) {
        processQueue(err, null);
        localStorage.clear();
        window.location.href = '/login';
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    const message = error.response?.data?.message || 'Erro ao conectar com o servidor';
    if (error.response?.status !== 401) toast.error(message);

    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// Barbershops
export const barbershopAPI = {
  list: (params) => api.get('/barbershops', { params }),
  getBySlug: (slug) => api.get(`/barbershops/slug/${slug}`),
  getMy: () => api.get('/barbershops/my'),
  getById: (id) => api.get(`/barbershops/${id}`),
  getDashboard: (id) => api.get(`/barbershops/${id}/dashboard`),
  create: (data) => api.post('/barbershops', data),
  update: (id, data) => api.put(`/barbershops/${id}`, data),
};

// Barbers
export const barberAPI = {
  listByBarbershop: (barbershopId) => api.get(`/barbers/barbershop/${barbershopId}`),
  getProfile: () => api.get('/barbers/profile'),
  updateProfile: (data) => api.put('/barbers/profile', data),
  getWorkingHours: () => api.get('/barbers/working-hours'),
  updateWorkingHours: (hours) => api.put('/barbers/working-hours', { hours }),
  addBlockedTime: (data) => api.post('/barbers/blocked-times', data),
  invite: (barbershopId, data) => api.post(`/barbers/barbershop/${barbershopId}/invite`, data),
};

// Appointments
export const appointmentAPI = {
  getSlots: (params) => api.get('/appointments/slots', { params }),
  getMy: (params) => api.get('/appointments/my', { params }),
  getBarber: (params) => api.get('/appointments/barber', { params }),
  getBarbershop: (barbershopId, params) => api.get(`/appointments/barbershop/${barbershopId}`, { params }),
  create: (data) => api.post('/appointments', data),
  cancel: (id, reason) => api.patch(`/appointments/${id}/cancel`, { reason }),
  updateStatus: (id, status) => api.patch(`/appointments/${id}/status`, { status }),
};

// Services
export const serviceAPI = {
  list: (barbershopId) => api.get(`/services/barbershop/${barbershopId}`),
  create: (barbershopId, data) => api.post(`/services/barbershop/${barbershopId}`, data),
  update: (id, data) => api.put(`/services/${id}`, data),
};

// Reviews
export const reviewAPI = {
  list: (barbershopId, params) => api.get(`/reviews/barbershop/${barbershopId}`, { params }),
  create: (data) => api.post('/reviews', data),
};

// Notifications
export const notificationAPI = {
  get: () => api.get('/notifications'),
  markRead: () => api.patch('/notifications/read-all'),
};

// Admin
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getRevenue: (params) => api.get('/admin/revenue', { params }),
  listBarbershops: (params) => api.get('/admin/barbershops', { params }),
  approveBarbershop: (id) => api.patch(`/admin/barbershops/${id}/approve`),
  toggleBarbershop: (id) => api.patch(`/admin/barbershops/${id}/toggle`),
  updatePlan: (id, data) => api.patch(`/admin/barbershops/${id}/plan`, data),
  listUsers: (params) => api.get('/admin/users', { params }),
  toggleUser: (id) => api.patch(`/admin/users/${id}/toggle`),
};

export default api;
