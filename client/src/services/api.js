import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('/uploads/') && baseURL.startsWith('http')) {
    try {
      const origin = new URL(baseURL).origin;
      return `${origin}${url}`;
    } catch {
      return url;
    }
  }
  return url;
}

export default api;
