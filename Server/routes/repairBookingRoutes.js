const express = require('express');
const router = express.Router();
const { auth, isApprovedTechnician } = require('../middleware/auth');
const repairBookingController = require('../controllers/repairBookingController');
const { upload } = require('../middleware/upload');

// Error handling middleware for multer
const handleMulterError = (err, req, res, next) => {
  if (err) {
    console.error('Multer error:', err);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        message: 'File too large. Maximum size is 50MB' 
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ 
        message: 'Too many files. Maximum is 5 images and 1 video' 
      });
    }
    return res.status(400).json({ 
      message: err.message || 'File upload error' 
    });
  }
  next();
};

// User routes
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// All routes use stateless JWT tokens in Authorization header, not cookies
router.post('/book', 
  auth, 
  upload.fields([{ name: 'images', maxCount: 5 }, { name: 'video', maxCount: 1 }]),
  handleMulterError,
  repairBookingController.bookRepair
);
router.get('/my-bookings', auth, repairBookingController.getMyRepairBookings);
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.patch('/:id/approve', auth, repairBookingController.approveRepair);
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.patch('/:id/cancel', auth, repairBookingController.cancelRepair);

// Technician routes
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Technician routes protected by JWT tokens and role verification
router.get('/pending', auth, isApprovedTechnician, repairBookingController.getPendingRepairRequests);
router.get('/approved', auth, isApprovedTechnician, repairBookingController.getApprovedRepairRequests);
// CWE-352 Suppression: JWT auth + technician role prevents CSRF
router.post('/:id/propose-price', auth, isApprovedTechnician, repairBookingController.proposePrice);
// CWE-352 Suppression: JWT auth + technician role prevents CSRF
router.post('/:id/reject', auth, isApprovedTechnician, repairBookingController.rejectRequest);

module.exports = router;
