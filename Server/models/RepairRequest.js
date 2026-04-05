// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const mongoose = require('mongoose'); // Standard top-level require, not lazy loading

const repairRequestSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  laptopModel: {
    type: String,
    required: true
  },
  serviceType: {
    type: String,
    required: true,
    enum: [
      'Screen Replacement',
      'Battery Replacement',
      'Keyboard Repair',
      'Hard Drive/SSD Upgrade',
      'RAM Upgrade',
      'Software Issues',
      'Virus Removal',
      'Water Damage',
      'Overheating Problem',
      'Other'
    ]
  },
  issueDescription: {
    type: String,
    default: ''
  },
  preferredDate: {
    type: Date,
    required: true
  },
  issueVideo: {
    type: String,
    default: ""
  },
  issueImages: {
    type: [String],
    default: []
  },
  status: {
    type: String,
    enum: [
      'pending',
      'assigned',
      'price_proposed',
      'approved_by_user',
      'technician_assigned',
      'in_progress',
      'diagnosed',
      'repairing',
      'repair_completed',
      'completed_by_technician',
      'awaiting_payment',
      'payment_pending',
      'paid',
      'payment_completed',
      'repair_closed',
      'closed',
      'cancelled'
    ],
    default: 'pending'
  },
  estimatedPrice: {
    type: Number,
    default: 0
  },
  technicianMessage: {
    type: String,
    default: ''
  },
  assignedTechnician: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  technicianId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  // Payment fields
  repairPrice: {
    type: Number,
    default: 0
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['UPI', 'Card', 'NetBanking', 'COD', 'Razorpay'],
    default: null
  },
  paymentId: {
    type: String,
    default: null
  },
  paymentDate: {
    type: Date,
    default: null
  },
  payoutStatus: {
    type: String,
    enum: ['pending', 'paid'],
    default: 'pending'
  },
  technicianPayoutStatus: {
    type: String,
    enum: ['pending', 'paid'],
    default: 'pending'
  },
  technicianEarnings: {
    type: Number,
    default: 0
  },
  platformFee: {
    type: Number,
    default: 0
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  // Progress tracking
  trackingSteps: [{
    step: String,
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: {
      type: Date
    }
  }],
  currentStep: {
    type: Number,
    default: 0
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

// Update timestamp on save
repairRequestSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Initialize tracking steps before saving
repairRequestSchema.pre('save', function(next) {
  if (this.isNew && this.trackingSteps.length === 0) {
    this.trackingSteps = [
      { step: 'Request Received', completed: true, completedAt: new Date() },
      { step: 'Diagnosing', completed: false },
      { step: 'Repairing', completed: false },
      { step: 'Quality Check', completed: false },
      { step: 'Ready for Pickup', completed: false },
      { step: 'Completed', completed: false }
    ];
    this.currentStep = 0;
  }
  next();
});

// Indexes for performance
repairRequestSchema.index({ userId: 1, status: 1 });
repairRequestSchema.index({ customerId: 1, status: 1 });
repairRequestSchema.index({ technicianId: 1, status: 1 });
repairRequestSchema.index({ assignedTechnician: 1, status: 1 });
repairRequestSchema.index({ email: 1 });
repairRequestSchema.index({ status: 1, createdAt: -1 });
repairRequestSchema.index({ paymentStatus: 1 });

module.exports = mongoose.model('RepairRequest', repairRequestSchema);
