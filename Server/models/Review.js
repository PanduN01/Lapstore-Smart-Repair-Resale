const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  serviceType: {
    type: String,
    enum: ['repair', 'purchase', 'sell', 'general'],
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  title: {
    type: String,
    maxlength: 100,
    default: ''
  },
  text: {
    type: String,
    required: true,
    maxlength: 500
  },
  // Reference to the related transaction (optional)
  relatedOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  relatedRepairId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RepairRequest'
  },
  relatedSellRequestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SellRequest'
  },
  // Admin moderation
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  adminNote: {
    type: String,
    default: ''
  },
  // Display on homepage
  showOnHomepage: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for fast queries
reviewSchema.index({ status: 1, showOnHomepage: 1 });
reviewSchema.index({ userId: 1 });

module.exports = mongoose.model('Review', reviewSchema);
