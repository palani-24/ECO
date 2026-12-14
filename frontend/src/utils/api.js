import axios from 'axios';

// Connect to deployed API url if VITE_API_URL env is set, otherwise use local /api proxy
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

const CACHE_PREFIX = 'eco_cache_v1:';
const MAX_CACHE_CHARS = 250000; // avoid filling localStorage

const canCacheGet = (url = '') => {
  // Cache read-only endpoints that help the app feel useful offline.
  return /\/(user\/(pickups|transactions|leaderboard|impact|challenges|redemptions|notifications)|store\/products|notifications\/vapid-public-key|admin\/settings|driver\/(pickups|profile)|municipality\/(stats|heatmap-data|dump-reports)|support\/my-messages|auth\/profile)/.test(url);
};

const getCacheKey = (config) => {
  const base = config.baseURL || '';
  const url = config.url || '';
  const params = config.params ? JSON.stringify(config.params) : '';
  return CACHE_PREFIX + base + url + '?' + params;
};

const readCache = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.data ?? null;
  } catch {
    return null;
  }
};

const writeCache = (key, data) => {
  try {
    const payload = JSON.stringify({ ts: Date.now(), data });
    if (payload.length > MAX_CACHE_CHARS) return;
    localStorage.setItem(key, payload);
  } catch {
    // ignore quota/storage errors
  }
};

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
  (response) => {
    try {
      const method = (response?.config?.method || 'get').toLowerCase();
      const url = response?.config?.url || '';
      if (method === 'get' && response?.status === 200 && canCacheGet(url)) {
        writeCache(getCacheKey(response.config), response.data);
      }
    } catch {
      // ignore cache write failures
    }
    return response;
  },
  (error) => {
    const config = error?.config || {};
    const method = (config.method || 'get').toLowerCase();
    const url = config.url || '';
    const isNetworkError = !error?.response;

    // Offline/read fallback: serve last cached GET response when network is unavailable.
    if (isNetworkError && method === 'get' && canCacheGet(url)) {
      const cached = readCache(getCacheKey(config));
      if (cached !== null) {
        return Promise.resolve({
          data: cached,
          status: 200,
          statusText: 'OK (offline cache)',
          headers: {},
          config,
          request: error?.request,
          __fromOfflineCache: true
        });
      }
    }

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
