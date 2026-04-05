import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Health check function
export const checkServerHealth = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/health`, { timeout: 5000 });
    return response.data.status === 'OK';
  } catch (error) {
    console.error('Server health check failed:', error.message);
    return false;
  }
};

// Utility function to validate JWT token format
const isValidJWT = (token) => {
  if (!token || typeof token !== 'string') return false;
  // JWT format: header.payload.signature (3 parts separated by dots)
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  // Check if each part contains only valid base64url characters
  const base64UrlRegex = /^[A-Za-z0-9_-]+$/;
  return parts.every(part => base64UrlRegex.test(part));
};

// Secure token storage with validation
const setSecureToken = (token) => {
  if (!token || typeof token !== 'string') {
    throw new Error('Invalid token type');
  }
  
  if (!isValidJWT(token)) {
    throw new Error('Invalid token format');
  }
  
  localStorage.setItem('token', token);
  return token;
};

// Secure token retrieval with validation
const getSecureToken = () => {
  try {
    const token = localStorage.getItem('token');
    
    if (!token) {
      return null;
    }
    
    // Validate token format
    if (!isValidJWT(token)) {
      console.error('Corrupted token detected, removing');
      localStorage.removeItem('token');
      return null;
    }
    
    // Additional XSS protection: Check for dangerous characters
    if (/[<>"'`]/.test(token)) {
      console.error('Token contains dangerous characters, removing');
      localStorage.removeItem('token');
      return null;
    }
    
    return token;
  } catch (error) {
    console.error('Error retrieving token:', error);
    localStorage.removeItem('token');
    return null;
  }
};

const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  withCredentials: true,
  timeout: 30000, // 30 second timeout
  headers: {
    'Content-Type': 'application/json'
  }
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = getSecureToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor with retry logic
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error.message);
      
      // Retry logic for network errors
      if (!originalRequest._retryCount) {
        originalRequest._retryCount = 0;
      }
      
      if (originalRequest._retryCount < 2) {
        originalRequest._retryCount++;
        console.log(`Retrying request (attempt ${originalRequest._retryCount})...`);
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, 1000 * originalRequest._retryCount));
        
        return api(originalRequest);
      }
      
      return Promise.reject({
        message: 'Cannot connect to server. Please check if the backend is running.',
        isNetworkError: true
      });
    }

    // Handle 401 Unauthorized - Token refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(token => {
            originalRequest.headers['Authorization'] = 'Bearer ' + token;
            return api(originalRequest);
          })
          .catch(err => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${API_URL}/api/v1/auth/refresh`,
          {},
          { withCredentials: true }
        );

        const { accessToken } = data;
        
        // Validate and sanitize token before storage
        if (!accessToken) {
          throw new Error('No access token received');
        }
        
        const sanitizedToken = setSecureToken(accessToken);
        api.defaults.headers.common['Authorization'] = 'Bearer ' + sanitizedToken;
        originalRequest.headers['Authorization'] = 'Bearer ' + sanitizedToken;

        processQueue(null, sanitizedToken);
        return api(originalRequest);
      } catch (err) {
        processQueue(err, null);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export { API_URL, setSecureToken, getSecureToken, isValidJWT };
export default api;
