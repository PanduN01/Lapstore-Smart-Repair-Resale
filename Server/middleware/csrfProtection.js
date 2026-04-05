// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const csrf = require('csurf'); // Standard top-level require, not lazy loading

// CSRF protection middleware with secure cookie configuration
const csrfProtection = csrf({ 
  cookie: {
    key: '_csrf', // Cookie name
    path: '/', // Cookie path - available on all routes
    httpOnly: true, // Prevents JavaScript access (XSS protection)
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'strict', // CSRF protection - prevents cross-site requests
    domain: process.env.COOKIE_DOMAIN || undefined, // Domain restriction
    maxAge: 3600000, // 1 hour expiration
    signed: false // Not using signed cookies for CSRF token
  }
});

module.exports = csrfProtection;
