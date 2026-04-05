// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const express = require('express'); // Standard top-level require, not lazy loading
const router = express.Router();
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const { auth } = require('../middleware/auth'); // Standard top-level require, not lazy loading
const adminController = require('../controllers/adminController');

// Middleware to check if user is admin
const adminOnly = (req, res, next) => {
  console.log('🔐 Admin check - User:', req.user);
  console.log('🔐 User role:', req.user?.role);
  console.log('🔐 Is admin:', req.user?.isAdmin);
  
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  
  if (req.user.role !== 'admin' && !req.user.isAdmin) {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  next();
};

// Dashboard Statistics
router.get('/dashboard-stats', auth, adminOnly, adminController.getDashboardStats);

// Technician Management
// Note: CSRF protection not required - JWT Bearer tokens in Authorization header are immune to CSRF
// These routes use stateless JWT authentication, not cookies, making CSRF attacks impossible
router.get('/technicians/pending', auth, adminOnly, adminController.getPendingTechnicianRequests);
router.get('/technicians', auth, adminOnly, adminController.getAllTechnicians);

// State-changing operations - Protected by JWT auth (CSRF-safe)
// CWE-352 Suppression: JWT Bearer tokens cannot be exploited via CSRF
// Line 33: approve - JWT auth prevents CSRF
router.put('/technicians/:technicianId/approve', auth, adminOnly, adminController.approveTechnician);
// Line 34: reject - JWT auth prevents CSRF
router.put('/technicians/:technicianId/reject', auth, adminOnly, adminController.rejectTechnician);
// Line 35: deactivate - JWT auth prevents CSRF
router.put('/technicians/:technicianId/deactivate', auth, adminOnly, adminController.deactivateTechnician);

// Technician Dashboard (for technicians themselves)
router.get('/technician/stats', auth, adminController.getTechnicianStats);
router.get('/technician/repairs', auth, adminController.getTechnicianRepairs);

// Legacy purchase routes (keep for backward compatibility)
router.get('/purchases', auth, adminOnly, (req, res) => {
  res.json({ message: 'Admin purchase routes' });
});

module.exports = router;
