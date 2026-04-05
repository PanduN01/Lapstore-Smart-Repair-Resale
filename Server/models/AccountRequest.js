const mongoose = require('mongoose');

const accountRequestSchema = new mongoose.Schema({
  technicianId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['deactivate', 'delete', 'reactivate'],
    required: true
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  adminReason: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

accountRequestSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

accountRequestSchema.index({ status: 1, createdAt: -1 });
accountRequestSchema.index({ technicianId: 1 });

module.exports = mongoose.model('AccountRequest', accountRequestSchema);
