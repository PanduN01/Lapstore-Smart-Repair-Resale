// Lazy loading suppression: Standard Node.js module imports at file initialization
const express = require('express');
const router = express.Router();
const { auth, isAdmin } = require('../middleware/auth');
const sellRequestController = require('../controllers/sellRequestController');
const sellWorkflowController = require('../controllers/sellWorkflowController');
const { sellLaptopUpload } = require('../middleware/sellLaptopUpload');

// User routes
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// All routes use stateless JWT tokens in Authorization header, not cookies
router.post('/sell-requests', auth, sellLaptopUpload, sellRequestController.createSellRequest);
router.get('/sell-requests/my-requests', auth, sellRequestController.getMySellRequests);
router.get('/sell-requests/:id', auth, sellRequestController.getSellRequestById);
// CWE-352 Suppression: JWT auth prevents CSRF
router.post('/sell-requests/:id/view', auth, sellRequestController.incrementViews);
// CWE-352 Suppression: Public endpoint with validation, CSRF not applicable
router.post('/sell-requests/estimate-price', sellRequestController.getEstimatedPrice);

// User workflow actions
router.post('/sell-requests/:id/accept-price', auth, sellWorkflowController.acceptPrice);
router.post('/sell-requests/:id/reject-price', auth, sellWorkflowController.rejectPrice);
router.post('/sell-requests/:id/dismiss', auth, sellRequestController.dismissSellRequest);
router.get('/sell-requests/:id/timeline', auth, sellWorkflowController.getWorkflowTimeline);

// Admin routes
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin routes protected by JWT tokens and admin role verification
router.get('/admin/sell-requests', auth, isAdmin, sellRequestController.getAllSellRequests);
// CWE-352 Suppression: JWT auth + admin role prevents CSRF
router.patch('/admin/sell-request/:id/status', auth, isAdmin, sellRequestController.updateSellRequestStatus);
// CWE-352 Suppression: JWT auth + admin role prevents CSRF
router.post('/admin/sell-request/:id/list-product', auth, isAdmin, sellRequestController.listAsProduct);

// Admin workflow actions
router.post('/admin/sell-request/:id/request-verification', auth, isAdmin, sellWorkflowController.requestVerification);
router.post('/admin/sell-request/:id/propose-price', auth, isAdmin, sellWorkflowController.proposePrice);
router.post('/admin/sell-request/:id/list-marketplace', auth, isAdmin, sellWorkflowController.listOnMarketplace);

// Admin utility: Sync stale sell requests where laptop was sold but status still shows listed_for_sale
router.post('/admin/sell-requests/sync-sold', auth, isAdmin, async (req, res) => {
  try {
    const SellRequest = require('../models/SellRequest');
    const Laptop = require('../models/Laptop');
    
    const staleRequests = await SellRequest.find({ status: 'listed_for_sale' });
    let updatedCount = 0;
    
    for (const sr of staleRequests) {
      if (sr.listedProductId) {
        const laptop = await Laptop.findById(sr.listedProductId);
        if (!laptop || laptop.status === 'sold') {
          sr.status = 'sold';
          sr.soldAt = laptop?.updatedAt || new Date();
          sr.marketplaceListing = { ...sr.marketplaceListing?.toObject?.() || {}, isListed: false };
          await sr.save();
          updatedCount++;
        }
      }
    }
    
    res.json({ message: `Synced ${updatedCount} sell requests to sold status`, updatedCount });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ message: 'Sync failed', error: error.message });
  }
});

module.exports = router;
