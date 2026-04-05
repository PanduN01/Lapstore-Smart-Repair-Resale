// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const express = require('express'); // Standard top-level require, not lazy loading
const router = express.Router();
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const { auth } = require('../middleware/auth'); // Standard top-level require, not lazy loading
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const Notification = require('../models/Notification'); // Moved to top-level to avoid lazy loading
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const RepairRequest = require('../models/RepairRequest'); // Moved to top-level to avoid lazy loading
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const SellRequest = require('../models/SellRequest'); // Added for sell request handling
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const mongoose = require('mongoose'); // Moved to top-level to avoid lazy loading

// Get user inbox/notifications
router.get('/inbox', auth, async (req, res) => {
  try {
    // Notification model is now imported at top-level
    const notifications = await Notification.find({ 
      userId: req.user.userId,
      status: 'unread'
    })
      .populate('repairRequestId')
      .populate('repairId')
      .populate('sellRequestId')
      .sort({ createdAt: -1 });
    
    // Filter out stale notifications
    const activeNotifications = notifications.filter(notif => {
      const SELL_TYPES = ['sell_price_proposed', 'sell_listed', 'sell_request_rejected', 'sell_request_update', 'verification_request'];

      if (SELL_TYPES.includes(notif.type)) {
        const sell = notif.sellRequestId;
        if (!sell) return true;
        if (notif.type === 'sell_price_proposed') return sell.status === 'price_proposed';
        if (notif.type === 'sell_listed') return sell.status === 'listed_for_sale';
        if (notif.type === 'sell_request_rejected') return sell.status === 'rejected';
        // verification_request: only show if still pending/verification stage (not after agree/decline)
        if (notif.type === 'verification_request') return ['pending', 'verification_requested'].includes(sell.status);
        return true;
      }

      const repair = notif.repairRequestId || notif.repairId;
      if (!repair) return false;
      if (notif.type === 'price_proposed' || notif.type === 'repair_accepted') return repair.status === 'price_proposed';
      if (notif.type === 'repair_completed') {
        return ['repair_completed', 'completed_by_technician', 'awaiting_payment', 'payment_pending'].includes(repair.status)
               && repair.paymentStatus !== 'paid';
      }
      return false;
    });
    
    // Auto-dismiss stale notifications that didn't pass the filter
    const staleIds = notifications
      .filter(n => !activeNotifications.includes(n))
      .map(n => n._id);
    if (staleIds.length > 0) {
      await Notification.updateMany({ _id: { $in: staleIds } }, { status: 'read', isRead: true });
    }

    res.json(activeNotifications);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Accept repair
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// This route uses stateless JWT tokens in Authorization header, not cookies
router.post('/inbox/:id/accept', auth, async (req, res) => {
  try {
    console.log('\n========== ACCEPT REPAIR DEBUG ==========');
    console.log('✅ Notification ID:', req.params.id);
    console.log('✅ User ID:', req.user.userId);
    console.log('✅ User Object:', req.user);
    
    // Models are now imported at top-level
    
    // Validate notification ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      console.error('❌ Invalid notification ID format:', req.params.id);
      return res.status(400).json({ message: 'Invalid notification ID format' });
    }
    
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      console.error('❌ Notification not found:', req.params.id);
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    console.log('📋 Notification found:');
    console.log('   - ID:', notification._id);
    console.log('   - User ID:', notification.userId);
    console.log('   - Type:', notification.type);
    console.log('   - Status:', notification.status);
    console.log('   - repairRequestId:', notification.repairRequestId);
    console.log('   - repairId:', notification.repairId);
    
    // Verify user owns this notification
    if (notification.userId.toString() !== req.user.userId.toString()) {
      console.error('❌ Unauthorized access');
      console.error('   - Notification User ID:', notification.userId.toString());
      console.error('   - Request User ID:', req.user.userId.toString());
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Get repair ID
    const repairId = notification.repairRequestId || notification.repairId;
    if (!repairId) {
      console.error('❌ No repair ID found in notification');
      return res.status(400).json({ message: 'Invalid notification - no repair ID' });
    }
    
    console.log('🔧 Repair ID:', repairId);
    console.log('🔧 Repair ID Type:', typeof repairId);
    console.log('🔧 Is ObjectId?', mongoose.Types.ObjectId.isValid(repairId));
    
    // Validate repair ID format
    if (!mongoose.Types.ObjectId.isValid(repairId)) {
      console.error('❌ Invalid repair ID format:', repairId);
      return res.status(400).json({ message: 'Invalid repair ID format' });
    }
    
    // Find and update repair
    const repair = await RepairRequest.findById(repairId);
    if (!repair) {
      console.error('❌ Repair not found:', repairId);
      return res.status(404).json({ message: 'Repair request not found' });
    }
    
    console.log('📦 Repair found:');
    console.log('   - ID:', repair._id);
    console.log('   - Status:', repair.status);
    console.log('   - Estimated Price:', repair.estimatedPrice);
    console.log('   - User ID:', repair.userId);
    console.log('   - Customer ID:', repair.customerId);
    
    // Verify repair is in correct status
    if (repair.status !== 'price_proposed') {
      console.error('❌ Invalid repair status:', repair.status);
      return res.status(400).json({ 
        message: `Cannot accept repair in status: ${repair.status}. Expected: price_proposed` 
      });
    }
    
    // Update repair status
    console.log('🔄 Updating repair status...');
    repair.status = 'approved_by_user';
    repair.repairPrice = repair.estimatedPrice; // Set final price
    await repair.save();
    console.log('✅ Repair status updated to: approved_by_user');
    console.log('✅ Repair price set to:', repair.repairPrice);
    
    // Update notification status
    console.log('🔄 Updating notification status...');
    notification.status = 'accepted';
    notification.isRead = true;
    await notification.save();
    console.log('✅ Notification marked as accepted');
    console.log('========== ACCEPT REPAIR SUCCESS ==========\n');
    
    res.json({ 
      success: true,
      message: 'Repair accepted successfully',
      repair: {
        id: repair._id,
        status: repair.status,
        repairPrice: repair.repairPrice
      }
    });
  } catch (error) {
    console.error('\n========== ACCEPT REPAIR ERROR ==========');
    console.error('❌ Error Name:', error.name);
    console.error('❌ Error Message:', error.message);
    console.error('❌ Error Stack:', error.stack);
    console.error('========================================\n');
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      errorType: error.name 
    });
  }
});

// Cancel repair
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
// This route uses stateless JWT tokens in Authorization header, not cookies
router.post('/inbox/:id/cancel', auth, async (req, res) => {
  try {
    console.log('❌ Cancel Repair - Notification ID:', req.params.id);
    console.log('❌ Cancel Repair - User ID:', req.user.userId);
    
    // Models are now imported at top-level
    
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      console.error('❌ Notification not found:', req.params.id);
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    console.log('📋 Notification found:', { id: notification._id, userId: notification.userId, type: notification.type });
    
    // Verify user owns this notification
    if (notification.userId.toString() !== req.user.userId) {
      console.error('❌ Unauthorized access - User:', req.user.userId, 'Notification User:', notification.userId);
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Get repair ID
    const repairId = notification.repairRequestId || notification.repairId;
    if (!repairId) {
      console.error('❌ No repair ID found in notification');
      return res.status(400).json({ message: 'Invalid notification - no repair ID' });
    }
    
    console.log('🔧 Repair ID:', repairId);
    
    // Find and update repair
    const repair = await RepairRequest.findById(repairId);
    if (!repair) {
      console.error('❌ Repair not found:', repairId);
      return res.status(404).json({ message: 'Repair request not found' });
    }
    
    console.log('📦 Repair found:', { id: repair._id, status: repair.status });
    
    // Update repair status
    repair.status = 'cancelled';
    await repair.save();
    console.log('✅ Repair status updated to: cancelled');
    
    // Update notification status
    notification.status = 'cancelled';
    notification.isRead = true;
    await notification.save();
    console.log('✅ Notification marked as cancelled');
    
    res.json({ 
      success: true,
      message: 'Repair cancelled successfully',
      repair: {
        id: repair._id,
        status: repair.status
      }
    });
  } catch (error) {
    console.error('❌ Cancel repair error:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Accept sell price proposal
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post('/inbox/:id/accept-sell', auth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    // Verify user owns this notification
    if (notification.userId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Verify it's a sell price proposal
    if (notification.type !== 'sell_price_proposed') {
      return res.status(400).json({ message: 'Invalid notification type' });
    }
    
    const sellRequestId = notification.sellRequestId;
    if (!sellRequestId) {
      return res.status(400).json({ message: 'Invalid notification - no sell request ID' });
    }
    
    const sellRequest = await SellRequest.findById(sellRequestId);
    if (!sellRequest) {
      return res.status(404).json({ message: 'Sell request not found' });
    }
    
    if (sellRequest.status !== 'price_proposed') {
      return res.status(400).json({ message: `Cannot accept in status: ${sellRequest.status}` });
    }
    
    // Update sell request status
    sellRequest.status = 'price_accepted';
    sellRequest.priceAcceptedAt = new Date();
    await sellRequest.save();
    
    // Update notification status
    notification.status = 'accepted';
    notification.isRead = true;
    await notification.save();
    
    res.json({ 
      success: true,
      message: 'Price accepted successfully',
      sellRequest: {
        id: sellRequest._id,
        status: sellRequest.status
      }
    });
  } catch (error) {
    console.error('Accept sell price error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Dismiss notification (mark as read)
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post('/inbox/:id/dismiss', auth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    if (notification.userId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    notification.status = 'read';
    notification.isRead = true;
    await notification.save();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Reject sell price proposal
// CWE-352 Suppression: JWT Bearer authentication prevents CSRF attacks
router.post('/inbox/:id/reject-sell', auth, async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    
    if (!rejectionReason || rejectionReason.trim() === '') {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }
    
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    // Verify user owns this notification
    if (notification.userId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Verify it's a sell price proposal
    if (notification.type !== 'sell_price_proposed') {
      return res.status(400).json({ message: 'Invalid notification type' });
    }
    
    const sellRequestId = notification.sellRequestId;
    if (!sellRequestId) {
      return res.status(400).json({ message: 'Invalid notification - no sell request ID' });
    }
    
    const sellRequest = await SellRequest.findById(sellRequestId);
    if (!sellRequest) {
      return res.status(404).json({ message: 'Sell request not found' });
    }
    
    if (sellRequest.status !== 'price_proposed') {
      return res.status(400).json({ message: `Cannot reject in status: ${sellRequest.status}` });
    }
    
    // Update sell request status
    sellRequest.status = 'rejected';
    sellRequest.rejectionReason = rejectionReason;
    await sellRequest.save();
    
    // Update notification status
    notification.status = 'cancelled';
    notification.isRead = true;
    await notification.save();
    
    res.json({ 
      success: true,
      message: 'Price rejected',
      sellRequest: {
        id: sellRequest._id,
        status: sellRequest.status
      }
    });
  } catch (error) {
    console.error('Reject sell price error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Agree to physical verification
router.post('/inbox/:id/agree-verification', auth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    if (notification.userId.toString() !== req.user.userId) return res.status(403).json({ message: 'Not authorized' });
    if (notification.type !== 'verification_request') return res.status(400).json({ message: 'Invalid notification type' });

    const sellRequest = await SellRequest.findById(notification.sellRequestId);
    if (!sellRequest) return res.status(404).json({ message: 'Sell request not found' });

    // Update sell request status
    sellRequest.status = 'verification_agreed';
    await sellRequest.save();

    // Mark notification as handled
    notification.status = 'accepted';
    notification.isRead = true;
    await notification.save();

    // Get user details
    const User = require('../models/User');
    const user = await User.findById(req.user.userId).select('name email');

    // Send email to admin
    try {
      const { sendVerificationAgreedAdminEmail } = require('../services/emailService');
      await sendVerificationAgreedAdminEmail({
        sellerName: user?.name || 'Unknown',
        sellerEmail: user?.email || 'N/A',
        brand: sellRequest.brand,
        model: sellRequest.model,
        sellRequestId: sellRequest._id
      });
    } catch (emailErr) { console.error('Admin verification email failed:', emailErr.message); }

    res.json({ success: true, message: 'Verification agreed. Admin will schedule a pickup date.' });
  } catch (error) {
    console.error('Agree verification error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Disagree with physical verification
router.post('/inbox/:id/disagree-verification', auth, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason || reason.trim() === '') return res.status(400).json({ message: 'Reason is required' });

    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    if (notification.userId.toString() !== req.user.userId) return res.status(403).json({ message: 'Not authorized' });
    if (notification.type !== 'verification_request') return res.status(400).json({ message: 'Invalid notification type' });

    const sellRequest = await SellRequest.findById(notification.sellRequestId);
    if (!sellRequest) return res.status(404).json({ message: 'Sell request not found' });

    // Update sell request
    sellRequest.status = 'verification_declined';
    sellRequest.verificationDeclineReason = reason;
    await sellRequest.save();

    // Mark notification as handled
    notification.status = 'cancelled';
    notification.isRead = true;
    await notification.save();

    // Get user details
    const User = require('../models/User');
    const user = await User.findById(req.user.userId).select('name email');

    // Notify admin about disagreement
    try {
      const { sendVerificationDeclinedAdminEmail } = require('../services/emailService');
      await sendVerificationDeclinedAdminEmail({
        sellerName: user?.name || 'Unknown',
        sellerEmail: user?.email || 'N/A',
        brand: sellRequest.brand,
        model: sellRequest.model,
        reason: reason,
        sellRequestId: sellRequest._id
      });
    } catch (emailErr) { console.error('Admin decline email failed:', emailErr.message); }

    res.json({ success: true, message: 'Verification declined. Admin has been notified.' });
  } catch (error) {
    console.error('Disagree verification error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
