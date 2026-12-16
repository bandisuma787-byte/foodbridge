import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
export const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:8080';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('foodbridge_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('foodbridge_token');
      localStorage.removeItem('foodbridge_user');
    }
    return Promise.reject(error);
  }
);

// Helper to get stored auth user
export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('foodbridge_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredAuth = (authData) => {
  if (authData?.token) {
    localStorage.setItem('foodbridge_token', authData.token);
  }
  localStorage.setItem('foodbridge_user', JSON.stringify(authData));
};

export const clearStoredAuth = () => {
  localStorage.removeItem('foodbridge_token');
  localStorage.removeItem('foodbridge_user');
};

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const data = error?.response?.data;
  if (data?.fieldErrors) {
    const firstKey = Object.keys(data.fieldErrors)[0];
    if (firstKey) return data.fieldErrors[firstKey];
  }
  if (data?.message) return data.message;
  if (error?.message) return error.message;
  return fallback;
};

// Local clean SVG fallback when a donation has no uploaded photo
export const FALLBACK_FOOD_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 360" width="600" height="360">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e8f5e9"/>
          <stop offset="100%" stop-color="#c8e6c9"/>
        </linearGradient>
      </defs>
      <rect width="600" height="360" fill="url(#g)"/>
      <circle cx="300" cy="155" r="68" fill="#ffffff" stroke="#2e7d32" stroke-width="5"/>
      <path d="M268 155h64M300 123v64" stroke="#4caf50" stroke-width="8" stroke-linecap="round"/>
      <text x="300" y="262" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#1b5e20">FoodBridge Donation</text>
      <text x="300" y="292" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" fill="#2e7d32">Fresh Surplus Food Ready for Rescue</text>
    </svg>`
  );

export const getDonationImageUrl = (imageUrl) => {
  if (!imageUrl) return FALLBACK_FOOD_IMAGE;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('data:')) {
    return imageUrl;
  }
  return `${BACKEND_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
};

// Auth APIs
export const authAPI = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
};

// Donations APIs
export const donationsAPI = {
  getAll: (params = {}) => api.get('/donations', { params }),
  getMy: () => api.get('/donations/my'),
  getById: (id) => api.get(`/donations/${id}`),
  create: (formData) =>
    api.post('/donations', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, payload) => {
    if (payload instanceof FormData) {
      return api.put(`/donations/${id}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.put(`/donations/${id}`, payload);
  },
  remove: (id) => api.delete(`/donations/${id}`),
};

// NGO APIs
export const ngosAPI = {
  getAll: (verifiedOnly = false) => api.get('/ngos', { params: { verifiedOnly } }),
  getProfile: () => api.get('/ngos/profile'),
  updateProfile: (payload) => api.put('/ngos/profile', payload),
};

// Donation Requests APIs
export const requestsAPI = {
  create: (payload) => api.post('/requests', payload),
  getAll: () => api.get('/requests'),
  updateStatus: (id, payload) => api.put(`/requests/${id}/status`, payload),
};

// Admin APIs
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: () => api.get('/admin/users'),
  updateUserStatus: (id, enabled) => api.put(`/admin/users/${id}/status`, { enabled }),
  getNgos: () => api.get('/admin/ngos'),
  verifyNgo: (id, payload) => api.put(`/admin/ngos/${id}/verify`, payload),
};

// Gemini AI APIs
export const aiAPI = {
  getStatus: () => api.get('/ai/status'),
  matchNgos: (payload) => api.post('/ai/match-ngos', payload),
  generateDescription: (payload) => api.post('/ai/generate-description', payload),
  analyzePriority: (payload) => api.post('/ai/donation-priority', payload),
};

// GPS Location & Google Maps Routing APIs
export const locationAPI = {
  updateDonorLocation: (payload) => api.put('/location/donor', payload),
  updateNgoLocation: (payload) => api.put('/location/ngo', payload),
  getMapsConfig: () => api.get('/location/maps-config'),
  getNearbyDonations: (params = {}) => api.get('/location/nearby-donations', { params }),
  getNearbyDonors: (params = {}) => api.get('/location/nearby-donors', { params }),
  getRoute: (params = {}) => api.get('/location/route', { params }),
};

// Real-Time Notifications & Live Feed APIs
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

export const liveAPI = {
  getStats: () => api.get('/live/stats'),
  streamUrl: `${API_BASE_URL}/live/stream`,
};

export default api;
