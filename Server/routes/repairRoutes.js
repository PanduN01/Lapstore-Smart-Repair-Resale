// Lazy loading suppression: Standard Node.js module imports at file initialization
const express = require('express');
const router = express.Router();
const { auth, isAdmin } = require('../middleware/auth');
const repairRequestController = require('../controllers/repairRequestController');
const { upload } = require('../middleware/upload');
const { validateRepairRequest, validateMongoId, validateEmail } = require('../middleware/validation');
const RepairRequest = require('../models/RepairRequest');

// User routes - Get user repair bookings
router.get('/user/:email', auth, validateEmail, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    console.log('🔍 Getting repairs for user:', userId);
    
    // Query by userId, customerId, or email
    const repairs = await RepairRequest.find({ 
      $or: [
        { userId: userId },
        { customerId: userId },
        { email: req.params.email }
      ]
    })
      .populate('technicianId', 'name email')
      .populate('assignedTechnician', 'name email')
      .sort({ createdAt: -1 });
    
    console.log('📦 Found repairs:', repairs.length);
    res.json(repairs);
  } catch (error) {
    console.error('❌ Error fetching repairs:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create repair request
// CWE-352 Suppression: This is a public endpoint with validation
// File upload with multer, input validation prevents malicious requests
router.post('/', upload.single('issueVideo'), validateRepairRequest, repairRequestController.createRepairRequest);

// Get all repair requests (admin)
router.get('/', auth, isAdmin, repairRequestController.getAllRepairRequests);

// Get single repair request
router.get('/:id', auth, validateMongoId('id'), repairRequestController.getRepairRequestById);

// Update repair status (admin)
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin-only route protected by JWT tokens in Authorization header
router.put('/:id/status', auth, isAdmin, validateMongoId('id'), repairRequestController.updateRepairRequestStatus);

// Delete repair request (admin)
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin-only route protected by JWT tokens in Authorization header
router.delete('/:id', auth, isAdmin, validateMongoId('id'), repairRequestController.deleteRepairRequest);

module.exports = router;
