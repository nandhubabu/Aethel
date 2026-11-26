import axios from 'axios';

// Create an Axios instance configured for the API Gateway (Nginx)
let baseURL = import.meta.env.VITE_API_URL || '/api/v1';
if (baseURL.startsWith('http') && !baseURL.endsWith('/api/v1')) {
  baseURL = baseURL.replace(/\/$/, '') + '/api/v1';
}

// Create an Axios instance configured for the API Gateway
const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to attach JWT token to every request
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor to handle global errors (e.g., 401 Unauthorized)
apiClient.interceptors.response.use(
  (response) => {
    // If response is HTML instead of JSON (common when API URL is misconfigured and Vercel/Nginx serves index.html)
    if (typeof response.data === 'string' && (response.data.trim().startsWith('<!DOCTYPE') || response.data.trim().startsWith('<html'))) {
      return Promise.reject(new Error('Received HTML instead of JSON. Please verify that VITE_API_URL is configured.'));
    }
    return response.data;
  },
  (error) => {
    // If token expired or invalid, log out user
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('auth-expired'));
    }
    
    // Extract backend error message if available
    const message = error.response?.data?.message || error.message || 'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

export default apiClient;
