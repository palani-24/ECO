import axios from 'axios';

// Connect to deployed API url if VITE_API_URL env is set, otherwise use local /api proxy
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add interceptor to automatically insert authorization token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Keep the client session consistent when the server rejects an expired/invalid
// token. Auth-page 401s (bad credentials) are left to the page to display.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && typeof window !== 'undefined') {
      const authPages = ['/login', '/admin-login', '/signup', '/forgot-password', '/reset-password'];
      const onAuthPage = authPages.some((path) => window.location.pathname.startsWith(path));

      localStorage.removeItem('token');
      localStorage.removeItem('eco_user');
      window.dispatchEvent(new CustomEvent('eco:auth-expired'));

      if (!onAuthPage) {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
