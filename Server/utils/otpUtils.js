const crypto = require('crypto');

// In-memory rate limit store: { userId_type: { count, lastSent } }
const rateLimitStore = {};
const RATE_LIMIT_WINDOW = 60; // seconds
const RATE_LIMIT_MAX = 3;

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function hashOTP(otp) {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

// verifyOTP(entered, stored, isHashed)
function verifyOTP(entered, stored, isHashed = false) {
  if (!stored || !entered) return false;
  if (isHashed) return hashOTP(entered) === stored;
  return stored === entered;
}

function getOTPExpiry(minutes = 5) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

function checkRateLimit(userId, type) {
  const key = `${userId}_${type}`;
  const now = Date.now();
  const entry = rateLimitStore[key];

  if (!entry) return { allowed: true };

  const elapsed = (now - entry.lastSent) / 1000;
  if (elapsed >= RATE_LIMIT_WINDOW) {
    delete rateLimitStore[key];
    return { allowed: true };
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, remainingTime: Math.ceil(RATE_LIMIT_WINDOW - elapsed) };
  }

  return { allowed: true };
}

function updateRateLimit(userId, type) {
  const key = `${userId}_${type}`;
  const now = Date.now();
  const entry = rateLimitStore[key];

  if (!entry || (now - entry.lastSent) / 1000 >= RATE_LIMIT_WINDOW) {
    rateLimitStore[key] = { count: 1, lastSent: now };
  } else {
    rateLimitStore[key].count += 1;
    rateLimitStore[key].lastSent = now;
  }
}

function validateMobile(mobile) {
  return /^[6-9]\d{9}$/.test(mobile);
}

module.exports = {
  generateOTP,
  hashOTP,
  verifyOTP,
  getOTPExpiry,
  checkRateLimit,
  updateRateLimit,
  validateMobile
};
