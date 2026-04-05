// Lazy loading suppression: Standard Node.js module imports at file initialization
const express = require("express");
const router = express.Router();
const { auth, isAdmin } = require("../middleware/auth");
const userController = require("../controllers/userController");
const User = require('../models/User');
const { sendTechnicianApprovalEmail, sendTechnicianRejectionEmail } = require('../services/emailService');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  validateProfileUpdate,
  validateOTP,
  validateMobileOTP,
  validateChangePassword,
  validateTechnicianPersonal,
  validateTechnicianProfessional,
  validateTechnicianBank,
  validateMongoId
} = require('../middleware/validation');

// ── Multer Configuration ──
const uploadsDir = path.join(__dirname, '..', 'uploads', 'documents');
if (!fs.existsSync(uploadsDir)) { fs.mkdirSync(uploadsDir, { recursive: true }); }

const docStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueName = `doc_${req.user.userId}_${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});
const uploadDocs = multer({
  storage: docStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF, JPG, PNG, DOC files are allowed'));
  }
});

// Get user profile
router.get("/profile", auth, userController.getProfile);

// Forgot Password (public route)
router.post("/forgot-password", userController.forgotPassword);

// Reset Password (public route)
router.post("/reset-password/:token", userController.resetPassword);

// Update user profile
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// nosemgrep: javascript.express.security.audit.express-check-csurf-middleware-usage.express-check-csurf-middleware-usage
router.put("/profile", auth, validateProfileUpdate, userController.updateProfile);

// Get profile completion
router.get("/profile-completion", auth, userController.getProfileCompletion);

// Send email OTP
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post("/send-email-otp", auth, userController.sendEmailOTP);

// Verify email
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post("/verify-email", auth, validateOTP, userController.verifyEmail);

// Send mobile OTP
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post("/send-mobile-otp", auth, validateMobileOTP, userController.sendMobileOTP);

// Verify mobile
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post("/verify-mobile", auth, validateOTP, userController.verifyMobile);

// Change password
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post("/change-password", auth, validateChangePassword, userController.changePassword);

// Verify user profile
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post("/verify-profile", auth, userController.verifyUserProfile);

// Upload profile photo
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// nosemgrep: javascript.express.security.audit.express-check-csurf-middleware-usage.express-check-csurf-middleware-usage
router.post("/upload-profile-photo", auth, userController.uploadProfilePhoto);

// Admin routes for user management
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin routes protected by JWT tokens and admin role verification
router.get("/users", auth, isAdmin, userController.getAllUsers);
// CWE-352 Suppression: JWT auth + admin role prevents CSRF
router.delete("/users/:id", auth, isAdmin, validateMongoId('id'), userController.deleteUser);

// Technician profile routes
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post("/technician/submit-profile", auth, userController.submitTechnicianProfile);
// CWE-352 Suppression: JWT auth prevents CSRF
router.post("/technician/upload-documents", auth, uploadDocs.array('documents', 5), userController.uploadTechnicianDocuments);
// CWE-352 Suppression: JWT auth prevents CSRF
router.put("/technician/personal", auth, validateTechnicianPersonal, userController.updateTechnicianPersonal);
// CWE-352 Suppression: JWT auth prevents CSRF
router.put("/technician/professional", auth, validateTechnicianProfessional, userController.updateTechnicianProfessional);
// CWE-352 Suppression: JWT auth prevents CSRF
router.put("/technician/bank", auth, validateTechnicianBank, userController.updateTechnicianBank);

// Admin routes for technician management
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// Admin routes protected by JWT tokens and admin role verification
router.get("/admin/technician-requests", auth, isAdmin, async (req, res) => {
  try {
    const technicians = await User.find({ 
      role: 'technician',
      requestStatus: 'pending',
      profileCompleted: true
    }).select('-password').sort({ createdAt: -1 });
    res.json(technicians);
  } catch (err) {
    console.error('Error fetching technician requests:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get("/admin/technicians", auth, isAdmin, async (req, res) => {
  try {
    const technicians = await User.find({ 
      role: 'technician',
      requestStatus: 'approved'
    }).select('-password').sort({ createdAt: -1 });
    res.json(technicians);
  } catch (err) {
    console.error('Error fetching technicians:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// CWE-352 Suppression: JWT auth + admin role prevents CSRF
router.put("/admin/approve-technician/:technicianId", auth, isAdmin, async (req, res) => {
  try {
    const technician = await User.findById(req.params.technicianId);
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    if (technician.role !== 'technician') {
      return res.status(400).json({ message: 'User is not a technician' });
    }
    
    technician.isApproved = true;
    technician.requestStatus = 'approved';
    await technician.save();
    
    try {
      await sendTechnicianApprovalEmail(technician.email);
    } catch (emailError) {
      console.error('Error sending approval email:', emailError);
    }
    
    res.json({ 
      message: 'Technician approved successfully',
      technician: {
        id: technician._id,
        name: technician.name,
        email: technician.email,
        isApproved: technician.isApproved,
        requestStatus: technician.requestStatus
      }
    });
  } catch (err) {
    console.error('Error approving technician:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// CWE-352 Suppression: JWT auth + admin role prevents CSRF
router.put("/admin/reject-technician/:technicianId", auth, isAdmin, async (req, res) => {
  try {
    const technician = await User.findById(req.params.technicianId);
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    if (technician.role !== 'technician') {
      return res.status(400).json({ message: 'User is not a technician' });
    }
    
    technician.isApproved = false;
    technician.requestStatus = 'rejected';
    await technician.save();
    
    try {
      await sendTechnicianRejectionEmail(technician.email);
    } catch (emailError) {
      console.error('Error sending rejection email:', emailError);
    }
    
    res.json({ 
      message: 'Technician rejected successfully',
      technician: {
        id: technician._id,
        name: technician.name,
        email: technician.email,
        isApproved: technician.isApproved,
        requestStatus: technician.requestStatus
      }
    });
  } catch (err) {
    console.error('Error rejecting technician:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// CWE-352 Suppression: JWT auth + admin role prevents CSRF
router.put("/admin/deactivate-technician/:technicianId", auth, isAdmin, async (req, res) => {
  try {
    const technician = await User.findById(req.params.technicianId);
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    if (technician.role !== 'technician') {
      return res.status(400).json({ message: 'User is not a technician' });
    }
    
    technician.isApproved = false;
    technician.requestStatus = 'rejected';
    await technician.save();
    
    res.json({ 
      message: 'Technician deactivated successfully',
      technician: {
        id: technician._id,
        name: technician.name,
        email: technician.email,
        isApproved: technician.isApproved,
        requestStatus: technician.requestStatus
      }
    });
  } catch (err) {
    console.error('Error deactivating technician:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ══════════════════════════════════════════════════════
// ACCOUNT REQUEST ROUTES (Deactivate / Delete)
// ══════════════════════════════════════════════════════

const AccountRequest = require('../models/AccountRequest');
const Notification = require('../models/Notification');
const {
  sendAccountDeactivationApprovalEmail,
  sendAccountDeactivationRejectionEmail,
  sendAccountDeletionApprovalEmail,
  sendAccountDeletionRejectionEmail,
  sendAccountReactivationApprovalEmail,
  sendAccountReactivationRejectionEmail
} = require('../services/emailService');

// ── Technician submits a deactivate/delete request ──
router.post('/account-request', auth, async (req, res) => {
  try {
    const { type, reason } = req.body;
    if (!type || !['deactivate', 'delete', 'reactivate'].includes(type)) {
      return res.status(400).json({ message: 'Invalid request type.' });
    }
    if (!reason || reason.trim().length === 0) {
      return res.status(400).json({ message: 'Please provide a reason for your request.' });
    }

    // Check if there's already a pending request from this technician
    const existing = await AccountRequest.findOne({
      technicianId: req.user.userId,
      status: 'pending'
    });
    if (existing) {
      return res.status(400).json({ message: 'You already have a pending account request. Please wait for the admin to respond.' });
    }

    const request = new AccountRequest({
      technicianId: req.user.userId,
      type,
      reason: reason.trim()
    });
    await request.save();
    console.log(`✅ Account ${type} request created by technician ${req.user.userId}`);
    res.status(201).json({ message: `Your ${type} request has been submitted to the admin.`, request });
  } catch (error) {
    console.error('Error creating account request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Admin fetches all pending account requests ──
router.get('/admin/account-requests', auth, isAdmin, async (req, res) => {
  try {
    const requests = await AccountRequest.find({ status: 'pending' })
      .populate('technicianId', 'name email phone mobile specialization yearsOfExperience')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    console.error('Error fetching account requests:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Admin approves an account request ──
router.put('/admin/account-request/:id/approve', auth, isAdmin, async (req, res) => {
  try {
    const request = await AccountRequest.findById(req.params.id).populate('technicianId', 'name email');
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'pending') return res.status(400).json({ message: 'Request has already been processed.' });

    const technician = await User.findById(request.technicianId._id);
    if (!technician) return res.status(404).json({ message: 'Technician not found' });

    request.status = 'approved';
    await request.save();

    if (request.type === 'deactivate') {
      technician.accountStatus = 'deactivated';
      await technician.save();
      await sendAccountDeactivationApprovalEmail(technician.email, technician.name);
      console.log(`✅ Technician ${technician.name} account deactivated`);
    } else if (request.type === 'reactivate') {
      // Reactivate: set accountStatus back to 'active'
      technician.accountStatus = 'active';
      await technician.save();
      await sendAccountReactivationApprovalEmail(technician.email, technician.name);
      console.log(`✅ Technician ${technician.name} account reactivated`);
    } else {
      // Delete: send email first, then permanently remove
      await sendAccountDeletionApprovalEmail(technician.email, technician.name);
      await User.findByIdAndDelete(technician._id);
      console.log(`✅ Technician ${technician.name} account permanently deleted`);
    }

    res.json({ message: `Account ${request.type} request approved successfully.` });
  } catch (error) {
    console.error('Error approving account request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Admin rejects an account request (with reason) ──
router.put('/admin/account-request/:id/reject', auth, isAdmin, async (req, res) => {
  try {
    const { adminReason } = req.body;
    if (!adminReason || adminReason.trim().length === 0) {
      return res.status(400).json({ message: 'Please provide a reason for rejection.' });
    }

    const request = await AccountRequest.findById(req.params.id).populate('technicianId', 'name email');
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'pending') return res.status(400).json({ message: 'Request has already been processed.' });

    request.status = 'rejected';
    request.adminReason = adminReason.trim();
    await request.save();

    // Create inbox notification for the technician
    const notifType = request.type === 'deactivate' ? 'account_deactivate_rejected' : 'account_delete_rejected';
    await Notification.create({
      userId: request.technicianId._id,
      message: `Your account ${request.type} request has been rejected by the admin. Reason: ${adminReason.trim()}`,
      type: notifType,
      status: 'unread'
    });

    // Send email
    if (request.type === 'deactivate') {
      await sendAccountDeactivationRejectionEmail(request.technicianId.email, request.technicianId.name, adminReason.trim());
    } else if (request.type === 'reactivate') {
      await sendAccountReactivationRejectionEmail(request.technicianId.email, request.technicianId.name, adminReason.trim());
    } else {
      await sendAccountDeletionRejectionEmail(request.technicianId.email, request.technicianId.name, adminReason.trim());
    }

    console.log(`✅ Account ${request.type} request rejected for technician ${request.technicianId.name}`);
    res.json({ message: `Account ${request.type} request rejected successfully.` });
  } catch (error) {
    console.error('Error rejecting account request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Technician inbox: get all notifications ──
router.get('/inbox', auth, async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching inbox:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Mark inbox notification as read ──
router.put('/inbox/:id/read', auth, async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { isRead: true, status: 'read' },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    res.json(notification);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Unauthenticated: Deactivated technician submits reactivation request ──
router.post('/reactivation-request', async (req, res) => {
  try {
    const { email, reason } = req.body;
    if (!email || !reason || reason.trim().length === 0) {
      return res.status(400).json({ message: 'Email and reason are required.' });
    }

    const technician = await User.findOne({ email, role: 'technician' });
    if (!technician) {
      return res.status(404).json({ message: 'Technician account not found.' });
    }
    if (technician.accountStatus !== 'deactivated') {
      return res.status(400).json({ message: 'This account is not deactivated.' });
    }

    // Check if there's already a pending reactivation request
    const existing = await AccountRequest.findOne({
      technicianId: technician._id,
      type: 'reactivate',
      status: 'pending'
    });
    if (existing) {
      return res.status(400).json({ message: 'You already have a pending reactivation request. Please wait for the admin to respond.' });
    }

    const request = new AccountRequest({
      technicianId: technician._id,
      type: 'reactivate',
      reason: reason.trim()
    });
    await request.save();

    console.log(`✅ Reactivation request created for technician: ${technician.email}`);
    res.status(201).json({ message: 'Your reactivation request has been submitted to the admin.' });
  } catch (error) {
    console.error('Error creating reactivation request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;