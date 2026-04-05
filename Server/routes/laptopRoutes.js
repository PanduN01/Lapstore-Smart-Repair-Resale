const express = require('express');
const router = express.Router();
const laptopController = require('../controllers/laptopController');
const { auth, isAdmin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// Get all laptops
router.get('/', laptopController.getAllLaptops);

// Get laptop by ID
router.get('/:id', laptopController.getLaptopById);

// Get laptops by brand
router.get('/brand/:brand', laptopController.getLaptopsByBrand);

// Create laptop (admin only)
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin-only route protected by JWT tokens in Authorization header
router.post('/', auth, isAdmin, upload.array('images', 5), laptopController.createLaptop);

// Update laptop (admin only)
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin-only route protected by JWT tokens in Authorization header
router.put('/:id', auth, isAdmin, upload.array('images', 5), laptopController.updateLaptop);

// Delete laptop (admin only)
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin-only route protected by JWT tokens in Authorization header
router.delete('/:id', auth, isAdmin, laptopController.deleteLaptop);

module.exports = router;
