import axios from 'axios';

const getBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  const hostname = (typeof window !== 'undefined' && window.location?.hostname) ? window.location.hostname : '127.0.0.1';
  return `http://${hostname}:8000/api/v1`;
};

const BASE_URL = getBaseUrl();

// Fast in-memory GET cache + in-flight deduplication for instant section switching
const CACHE_TTL_MS = 120 * 1000;
const MAX_CACHE_ENTRIES = 200;
const responseCache = new Map();
const inFlightGets = new Map();

export const invalidateApiCache = (urlPrefix = '') => {
  if (!urlPrefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.includes(urlPrefix)) {
      responseCache.delete(key);
    }
  }
};

const serializeParams = (params) => {
  if (!params || typeof params !== 'object') return '';
  if (params instanceof URLSearchParams) return params.toString();
  const keys = Object.keys(params).sort();
  return keys
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .map((k) => `${k}=${String(params[k])}`)
    .join('&');
};

const buildCacheKey = (config) => {
  const token = (typeof window !== 'undefined' ? localStorage.getItem('access_token') : '') || '';
  const tokenTag = token.slice(-12);
  const query = serializeParams(config.params);
  return `${tokenTag}|${config.baseURL || ''}|${config.url || ''}?${query}`;
};

const defaultAdapter = axios.getAdapter(axios.defaults.adapter);

const cachingAdapter = async (config) => {
  const method = (config.method || 'get').toLowerCase();
  const isCacheableGet =
    method === 'get' &&
    (!config.responseType || config.responseType === 'json') &&
    !config.headers?.['X-Bypass-Cache'];

  if (!isCacheableGet) {
    const res = await defaultAdapter(config);
    if (method !== 'get' && res.status >= 200 && res.status < 300) {
      invalidateApiCache();
    }
    return res;
  }

  const key = buildCacheKey(config);
  const cached = responseCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return {
      ...cached.response,
      config,
    };
  }

  if (inFlightGets.has(key)) {
    const res = await inFlightGets.get(key);
    return {
      ...res,
      config,
    };
  }

  const reqPromise = defaultAdapter(config)
    .then((res) => {
      if (res.status >= 200 && res.status < 300) {
        if (responseCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = responseCache.keys().next().value;
          if (oldestKey) responseCache.delete(oldestKey);
        }
        responseCache.set(key, {
          ts: Date.now(),
          response: {
            data: res.data,
            status: res.status,
            statusText: res.statusText,
            headers: res.headers,
            request: res.request,
          },
        });
      }
      return res;
    })
    .finally(() => {
      inFlightGets.delete(key);
    });

  inFlightGets.set(key, reqPromise);
  return reqPromise;
};

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  adapter: cachingAdapter,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshTokenPromise = null;

const clearAuthAndRedirect = () => {
  invalidateApiCache();
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user_info');
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
};

// Request Interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor with single-flight token refresh lock
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthUrl =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/token/refresh');

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthUrl) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');

      if (!refreshToken) {
        clearAuthAndRedirect();
        return Promise.reject(error);
      }

      try {
        if (!refreshTokenPromise) {
          refreshTokenPromise = axios
            .post(`${BASE_URL}/auth/token/refresh/`, { refresh: refreshToken })
            .then((res) => {
              const newAccess = res.data.access;
              localStorage.setItem('access_token', newAccess);
              if (res.data.refresh) {
                localStorage.setItem('refresh_token', res.data.refresh);
              }
              return newAccess;
            })
            .finally(() => {
              refreshTokenPromise = null;
            });
        }

        const newAccess = await refreshTokenPromise;
        originalRequest.headers['Authorization'] = `Bearer ${newAccess}`;
        return axiosInstance(originalRequest);
      } catch (refreshErr) {
        clearAuthAndRedirect();
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
