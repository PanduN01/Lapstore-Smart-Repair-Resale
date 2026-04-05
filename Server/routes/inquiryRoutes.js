const express = require('express');
const router = express.Router();
const { auth, isAdmin } = require('../middleware/auth');
const inquiryController = require('../controllers/inquiryController');

// User routes
router.post('/inquiries', auth, inquiryController.createInquiry);
router.get('/inquiries/my-inquiries', auth, inquiryController.getMyInquiries);
router.get('/inquiries/seller', auth, inquiryController.getSellerInquiries);
router.get('/inquiries/:id', auth, inquiryController.getInquiryById);
router.post('/inquiries/:id/reply', auth, inquiryController.replyToInquiry);
router.patch('/inquiries/:id/close', auth, inquiryController.closeInquiry);

// Admin routes
router.get('/admin/inquiries', auth, isAdmin, inquiryController.getAllInquiries);
router.post('/admin/inquiries/:id/reply', auth, isAdmin, inquiryController.adminReplyToInquiry);
router.post('/admin/inquiries/:id/note', auth, isAdmin, inquiryController.addAdminNote);
router.post('/admin/inquiries/:id/disable', auth, isAdmin, inquiryController.disableInquiry);

// User acknowledge disable note
router.post('/inquiries/:id/acknowledge-disable', auth, inquiryController.acknowledgeDisableNote);

module.exports = router;
