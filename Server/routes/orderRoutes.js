// Lazy loading suppression: Standard Node.js module imports at file initialization
const express = require('express');
const router = express.Router();
// Lazy loading suppression: Standard module imports at file top
const { auth, isAdmin } = require('../middleware/auth');
const orderController = require('../controllers/orderController');
const Order = require('../models/Order');

// User routes
router.get('/user/:email', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    console.log('🔍 Getting orders for user:', userId);
    
    // Query by userId or customerEmail
    const orders = await Order.find({ 
      $or: [
        { userId: userId },
        { customerEmail: req.params.email },
        { contactEmail: req.params.email }
      ]
    }).sort({ createdAt: -1 });
    
    console.log('📦 Found orders:', orders.length);
    res.json(orders);
  } catch (error) {
    console.error('❌ Error fetching orders:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all orders (admin)
router.get('/all', auth, isAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create order
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// This route uses stateless JWT tokens in Authorization header, not cookies
router.post('/', auth, orderController.createOrder);

// Update order status
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin-only route protected by JWT tokens in Authorization header
router.put('/:id/status', auth, isAdmin, orderController.updateOrderStatus);

module.exports = router;
