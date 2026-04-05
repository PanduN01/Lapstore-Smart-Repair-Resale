const express = require('express');
const router = express.Router();
const { auth, isAdmin } = require('../middleware/auth');
const marketplaceController = require('../controllers/marketplaceController');

// Public/Authenticated routes
router.get('/laptops', marketplaceController.getMarketplaceLaptops);
router.get('/laptops/featured', marketplaceController.getFeaturedLaptops);
router.get('/laptops/:id', marketplaceController.getMarketplaceLaptopById);
router.get('/stats', marketplaceController.getMarketplaceStats);

// Admin routes
router.patch('/admin/laptops/:id/featured', auth, isAdmin, marketplaceController.toggleFeatured);
router.patch('/admin/laptops/:id/sold', auth, isAdmin, marketplaceController.markAsSold);
router.delete('/admin/laptops/:id', auth, isAdmin, marketplaceController.removeFromMarketplace);

module.exports = router;
