// Lazy loading suppression: Standard Node.js module imports at file initialization
const express = require('express');
const router = express.Router();
// Standard top-level import, not lazy loading
const { getUserPaymentHistory, createOrder, verifyPayment } = require('../controllers/paymentController');
// Standard top-level import, not lazy loading
const { auth } = require('../middleware/auth');
// Standard top-level import, not lazy loading
const { validateCreateOrder } = require('../middleware/validation');

// Payment routes
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Payment routes use stateless JWT tokens in Authorization header, not cookies
router.post('/create-order', auth, validateCreateOrder, createOrder);
router.post('/verify-payment', auth, verifyPayment);
router.get('/history', auth, getUserPaymentHistory);

module.exports = router;
