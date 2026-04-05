const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema({
  laptop: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Laptop',
    required: true
  },
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  messages: [{
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    senderRole: {
      type: String,
      enum: ['buyer', 'seller', 'admin'],
      required: true
    },
    message: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    read: {
      type: Boolean,
      default: false
    }
  }],
  status: {
    type: String,
    enum: ['open', 'in_progress', 'closed', 'converted'],
    default: 'open'
  },
  lastMessageAt: {
    type: Date,
    default: Date.now
  },
  adminNotes: [{
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    note: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  disabledByAdmin: {
    disabled: { type: Boolean, default: false },
    reason: { type: String, default: '' },
    disabledAt: { type: Date },
    buyerViewed: { type: Boolean, default: false },
    sellerViewed: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Inquiry', inquirySchema);
