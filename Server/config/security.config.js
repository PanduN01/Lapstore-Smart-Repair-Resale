// Security configuration and constants

// Password requirements
const PASSWORD_REQUIREMENTS = {
  minLength: 6,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecialChar: false
};

// JWT configuration
const JWT_CONFIG = {
  accessTokenExpiry: '15m',
  refreshTokenExpiry: '7d',
  algorithm: 'HS256'
};

// Rate limiting configuration
const RATE_LIMITS = {
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 requests per window
    message: 'Too many authentication attempts, please try again later.'
  },
  api: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per window
    message: 'Too many requests from this IP, please try again later.'
  },
  otp: {
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 3, // 3 OTP requests per window
    message: 'Too many OTP requests, please try again later.'
  }
};

// File upload limits
const UPLOAD_LIMITS = {
  maxFileSize: 10 * 1024 * 1024, // 10MB
  maxFiles: 5,
  allowedImageTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  allowedVideoTypes: ['video/mp4', 'video/mpeg', 'video/quicktime'],
  allowedDocTypes: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
};

// OTP configuration
const OTP_CONFIG = {
  length: 6,
  expiryMinutes: 5,
  maxAttempts: 3
};

// Session configuration
const SESSION_CONFIG = {
  cookieMaxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  cookieSecure: process.env.NODE_ENV === 'production',
  cookieHttpOnly: true,
  cookieSameSite: 'strict'
};

// CORS configuration
const CORS_CONFIG = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
};

// Helmet security headers
const HELMET_CONFIG = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' }
};

// Input validation patterns
const VALIDATION_PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[6-9]\d{9}$/,
  pincode: /^\d{6}$/,
  ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
  upi: /^[\w.-]+@[\w.-]+$/,
  bankAccount: /^\d{9,18}$/,
  mongoId: /^[0-9a-fA-F]{24}$/
};

// Sensitive fields to exclude from logs
const SENSITIVE_FIELDS = [
  'password',
  'token',
  'accessToken',
  'refreshToken',
  'otp',
  'emailOTP',
  'mobileOTP',
  'resetToken',
  'bankAccount',
  'ifscCode',
  'panCard',
  'cvv',
  'cardNumber'
];

// Error messages
const ERROR_MESSAGES = {
  UNAUTHORIZED: 'Authentication required',
  FORBIDDEN: 'Access denied',
  NOT_FOUND: 'Resource not found',
  VALIDATION_ERROR: 'Validation failed',
  SERVER_ERROR: 'Internal server error',
  TOKEN_EXPIRED: 'Token expired, please login again',
  INVALID_TOKEN: 'Invalid token',
  INVALID_CREDENTIALS: 'Invalid email or password',
  USER_EXISTS: 'User already exists',
  USER_NOT_FOUND: 'User not found',
  WEAK_PASSWORD: 'Password does not meet requirements',
  INVALID_OTP: 'Invalid or expired OTP',
  RATE_LIMIT: 'Too many requests, please try again later',
  FILE_TOO_LARGE: 'File size exceeds limit',
  INVALID_FILE_TYPE: 'Invalid file type',
  CSRF_INVALID: 'Invalid CSRF token'
};

// Success messages
const SUCCESS_MESSAGES = {
  REGISTER: 'Registration successful',
  LOGIN: 'Login successful',
  LOGOUT: 'Logout successful',
  PROFILE_UPDATED: 'Profile updated successfully',
  PASSWORD_CHANGED: 'Password changed successfully',
  OTP_SENT: 'OTP sent successfully',
  EMAIL_VERIFIED: 'Email verified successfully',
  MOBILE_VERIFIED: 'Mobile verified successfully',
  UPLOAD_SUCCESS: 'File uploaded successfully',
  DELETE_SUCCESS: 'Deleted successfully',
  UPDATE_SUCCESS: 'Updated successfully'
};

// Sanitize object by removing sensitive fields
const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  
  const sanitized = { ...obj };
  SENSITIVE_FIELDS.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });
  
  return sanitized;
};

// Validate password strength
const validatePassword = (password) => {
  const errors = [];
  
  if (password.length < PASSWORD_REQUIREMENTS.minLength) {
    errors.push(`Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`);
  }
  
  if (PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (PASSWORD_REQUIREMENTS.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (PASSWORD_REQUIREMENTS.requireNumber && !/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (PASSWORD_REQUIREMENTS.requireSpecialChar && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = {
  PASSWORD_REQUIREMENTS,
  JWT_CONFIG,
  RATE_LIMITS,
  UPLOAD_LIMITS,
  OTP_CONFIG,
  SESSION_CONFIG,
  CORS_CONFIG,
  HELMET_CONFIG,
  VALIDATION_PATTERNS,
  SENSITIVE_FIELDS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  sanitizeObject,
  validatePassword
};
