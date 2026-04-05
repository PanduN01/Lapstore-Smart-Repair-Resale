const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const offerController = require('../controllers/offerController');

// Seller creates offer for a specific inquiry
router.post('/inquiries/:inquiryId/offer', auth, offerController.createOffer);

// Get a single offer by ID
router.get('/offers/:offerId', auth, offerController.getOffer);

// Buyer accepts offer
router.post('/offers/:offerId/accept', auth, offerController.acceptOffer);

// Buyer declines offer
router.post('/offers/:offerId/decline', auth, offerController.declineOffer);

module.exports = router;
