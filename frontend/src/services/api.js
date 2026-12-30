import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const USER_TOKEN_KEY = 'foodie_hub_user_token';
const ADMIN_TOKEN_KEY = 'foodie_hub_admin_token';

let externalUserTokenGetter = null;

export function setUserTokenGetter(getterFn) {
  externalUserTokenGetter = typeof getterFn === 'function' ? getterFn : null;
}

export const tokenStorage = {
  getUserToken: () => localStorage.getItem(USER_TOKEN_KEY),
  setUserToken: (token) => localStorage.setItem(USER_TOKEN_KEY, token),
  clearUserToken: () => localStorage.removeItem(USER_TOKEN_KEY),

  getAdminToken: () => localStorage.getItem(ADMIN_TOKEN_KEY),
  setAdminToken: (token) => localStorage.setItem(ADMIN_TOKEN_KEY, token),
  clearAdminToken: () => localStorage.removeItem(ADMIN_TOKEN_KEY),
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const isAdminRoute = config.url?.startsWith('/admin') || config.url === '/auth/admin/me';
  let token = null;

  if (isAdminRoute) {
    token = tokenStorage.getAdminToken();
  } else if (externalUserTokenGetter) {
    try {
      token = await externalUserTokenGetter();
    } catch {
      token = null;
    }
  } else {
    token = tokenStorage.getUserToken();
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMessage = error.response?.data?.message;
    const message =
      serverMessage ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Unable to reach FOODIE HUB server. Please check your connection.');
    const normalized = new Error(message);
    normalized.status = error.response?.status;
    normalized.errors = error.response?.data?.errors;
    return Promise.reject(normalized);
  }
);

export default api;
