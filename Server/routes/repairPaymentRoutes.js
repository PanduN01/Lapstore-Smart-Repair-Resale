const express = require('express');
const router = express.Router();
const { auth, isAdmin, isApprovedTechnician } = require('../middleware/auth');
const csrfProtection = require('../middleware/csrfProtection');
const repairPaymentController = require('../controllers/repairPaymentController');
const repairWorkflowController = require('../controllers/repairWorkflowController');

// Customer routes
router.post('/:repairId/pay', auth, csrfProtection, repairPaymentController.payRepair);

// Admin routes
router.get('/admin/payments', auth, isAdmin, repairPaymentController.getRepairPayments);
router.post('/admin/:repairId/release-payout', auth, isAdmin, csrfProtection, repairPaymentController.releasePayout);

// Technician routes
router.get('/technician/earnings', auth, repairPaymentController.getTechnicianEarnings);
router.put('/technician/:repairId/set-price', auth, csrfProtection, repairPaymentController.setRepairPrice);
router.post('/propose-price', auth, isApprovedTechnician, csrfProtection, repairWorkflowController.proposePriceAlt);

module.exports = router;
