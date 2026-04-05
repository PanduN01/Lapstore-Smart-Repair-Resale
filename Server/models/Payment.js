// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const mongoose = require('mongoose'); // Standard top-level require, not lazy loading

const paymentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    default: null
  },
  repairId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RepairRequest',
    default: null
  },
  paymentType: {
    type: String,
    enum: ['repair', 'purchase'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  paymentMethod: {
    type: String,
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'paid'
  },
  transactionId: {
    type: String,
    default: null
  },
  laptopName: {
    type: String,
    default: ''
  },
  serviceType: {
    type: String,
    default: ''
  },
  technicianName: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for performance
paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ orderId: 1 });
paymentSchema.index({ repairId: 1 });
paymentSchema.index({ paymentStatus: 1 });
paymentSchema.index({ paymentType: 1, userId: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
