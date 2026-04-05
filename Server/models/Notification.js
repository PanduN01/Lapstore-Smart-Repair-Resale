// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const mongoose = require('mongoose'); // Standard top-level require, not lazy loading

const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  repairRequestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RepairRequest',
    default: null
  },
  sellRequestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SellRequest',
    default: null
  },
  repairId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RepairRequest',
    default: null
  },
  message: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['repair_update', 'payment_reminder', 'repair_completed', 'price_proposed', 'repair_accepted', 'payment_required', 'verification_request', 'sell_price_proposed', 'sell_request_rejected', 'sell_listed', 'sell_request_update', 'marketplace_inquiry', 'marketplace_inquiry_reply', 'laptop_sold', 'wallet_credited', 'withdrawal_requested', 'withdrawal_processed', 'account_deactivate_approved', 'account_deactivate_rejected', 'account_delete_approved', 'account_delete_rejected'],
    default: 'repair_update'
  },
  status: {
    type: String,
    enum: ['unread', 'read', 'accepted', 'cancelled'],
    default: 'unread'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  estimatedPrice: {
    type: Number,
    default: 0
  },
  priceReasons: {
    type: [String],
    default: []
  },
  sellRequestData: {
    brand: String,
    model: String,
    expectedPrice: Number,
    estimatedPrice: Number
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for performance
notificationSchema.index({ userId: 1, status: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ repairId: 1 });
notificationSchema.index({ repairRequestId: 1 });
notificationSchema.index({ type: 1, userId: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
