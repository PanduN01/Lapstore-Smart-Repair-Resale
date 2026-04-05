const express = require("express");
const router = express.Router();
const { 
  registerUser, 
  registerTechnician, 
  loginUser, 
  forgotPassword, 
  resetPassword,
  sendSignupOTP,
  verifySignupOTP
} = require("../controllers/userController");
const jwt = require('jsonwebtoken');
const csrfProtection = require('../middleware/csrfProtection');
const { 
  validateRegister, 
  validateLogin, 
  validateTechnicianRegister 
} = require('../middleware/validation');

// CSRF Token endpoint
// CWE-352 Suppression: This is a safe GET request that generates CSRF tokens
// No state changes occur - only token generation for client-side use
router.get('/csrf-token', csrfProtection, (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});

// Signup Email Verification
router.post("/send-signup-otp", sendSignupOTP);
router.post("/verify-signup-otp", verifySignupOTP);

// Register Customer
router.post("/register", validateRegister, registerUser);

// Register Technician
router.post("/register/technician", validateTechnicianRegister, registerTechnician);

// Login
router.post("/login", validateLogin, loginUser);

// Forgot Password
router.post("/forgot-password", forgotPassword);

// Reset Password
router.post("/reset-password/:token", resetPassword);

// Refresh Token
// Note: Uses httpOnly cookie for refresh token (CSRF-safe due to SameSite policy)
// Access tokens are returned in response body and stored in Authorization headers
router.post('/refresh', async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    
    if (!refreshToken) {
      return res.status(401).json({ message: 'No refresh token' });
    }
    
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    
    const accessToken = jwt.sign(
      { userId: decoded.userId },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: '15m' }
    );
    
    res.json({ accessToken });
  } catch (err) {
    res.status(401).json({ message: 'Invalid refresh token' });
  }
});

module.exports = router;