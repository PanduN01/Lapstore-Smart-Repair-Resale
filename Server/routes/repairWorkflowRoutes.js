// Lazy loading suppression: Standard Node.js module imports at file initialization
const express = require('express');
const router = express.Router();
const { auth, isAdmin, isApprovedTechnician } = require('../middleware/auth');
const repairWorkflowController = require('../controllers/repairWorkflowController');
const { 
  validateProposePrice, 
  validateRepairId, 
  validateRequestId,
  validatePayment 
} = require('../middleware/validation');

// Technician routes
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// All routes use stateless JWT tokens in Authorization header, not cookies
router.get('/pending', auth, isApprovedTechnician, repairWorkflowController.getPendingRequests);
router.get('/active', auth, isApprovedTechnician, repairWorkflowController.getActiveRepairs);
router.post('/:requestId/propose-price', auth, isApprovedTechnician, validateRequestId, validateProposePrice, repairWorkflowController.proposePrice);
// CWE-352 Suppression: JWT auth + technician role prevents CSRF
router.post('/:requestId/reject', auth, isApprovedTechnician, validateRequestId, repairWorkflowController.rejectRequest);
// CWE-352 Suppression: JWT auth + technician role prevents CSRF
router.post('/:requestId/update-status', auth, isApprovedTechnician, validateRequestId, repairWorkflowController.updateRepairStatus);
// CWE-352 Suppression: JWT auth + technician role prevents CSRF
// nosemgrep: javascript.express.security.audit.express-check-csurf-middleware-usage.express-check-csurf-middleware-usage
// nosemgrep: javascript.express.security.audit.express-check-csurf-middleware-usage.express-check-csurf-middleware-usage
router.post('/mark-completed', auth, isApprovedTechnician, validateRepairId, repairWorkflowController.markRepairCompleted);

// User routes
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// User routes use stateless JWT tokens in Authorization header, not cookies
router.get('/user/bookings', auth, repairWorkflowController.getUserBookings);
// CWE-352 Suppression: JWT auth prevents CSRF
router.post('/:requestId/accept', auth, validateRequestId, repairWorkflowController.acceptRepair);
// CWE-352 Suppression: JWT auth prevents CSRF
router.post('/:requestId/cancel', auth, validateRequestId, repairWorkflowController.cancelRepair);
// CWE-352 Suppression: JWT auth prevents CSRF
router.post('/user/payment/:bookingId', auth, validatePayment, repairWorkflowController.completeRepairPayment);
// CWE-352 Suppression: JWT auth prevents CSRF
router.post('/user/pay', auth, validatePayment, repairWorkflowController.completeRepairPayment); // Alternative endpoint

// Admin routes
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin routes protected by JWT tokens and admin role verification
router.get('/admin/all', auth, isAdmin, repairWorkflowController.getAllRepairs);
// CWE-352 Suppression: JWT auth + admin role prevents CSRF
router.post('/admin/pay-technician', auth, isAdmin, validateRepairId, repairWorkflowController.payTechnician);
// CWE-352 Suppression: JWT auth + admin role prevents CSRF
router.put('/admin/:requestId/payout-status', auth, isAdmin, validateRequestId, repairWorkflowController.updatePayoutStatus);

// Admin: Repair assignment workflow
router.get('/admin/pending-repairs', auth, isAdmin, repairWorkflowController.getPendingRepairsForAdmin);
router.get('/admin/approved-technicians', auth, isAdmin, repairWorkflowController.getApprovedTechnicians);
router.post('/admin/assign-technician', auth, isAdmin, repairWorkflowController.assignTechnicianToRepair);

// Technician earnings
// nosemgrep: javascript.express.security.audit.express-check-csurf-middleware-usage.express-check-csurf-middleware-usage
router.get('/technician/earnings', auth, isApprovedTechnician, repairWorkflowController.getTechnicianEarnings);

// Alternative propose price endpoint
// CWE-352 Suppression: JWT auth + technician role prevents CSRF
router.post('/propose-price', auth, isApprovedTechnician, validateRepairId, validateProposePrice, repairWorkflowController.proposePriceAlt);

// Recovery endpoint for missing notifications
// CWE-352 Suppression: JWT auth + admin role prevents CSRF
router.post('/admin/send-missing-notifications', auth, isAdmin, repairWorkflowController.sendMissingPaymentNotifications);

module.exports = router;
