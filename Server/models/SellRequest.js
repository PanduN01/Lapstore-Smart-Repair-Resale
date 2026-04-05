// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const mongoose = require('mongoose'); // Standard top-level require, not lazy loading

const sellRequestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  brand: {
    type: String,
    required: true
  },
  model: {
    type: String,
    required: true
  },
  processor: {
    type: String,
    required: true
  },
  ram: {
    type: String,
    required: true
  },
  storage: {
    type: String,
    required: true
  },
  age: {
    type: String,
    required: true
  },
  condition: {
    type: String,
    enum: ['Excellent', 'Good', 'Average', 'Damaged'],
    required: true
  },
  expectedPrice: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  images: [{
    type: String
  }],
  video: {
    type: String
  },
  address: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  pincode: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  views: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['pending', 'verification_requested', 'verification_agreed', 'verification_declined', 'price_proposed', 'price_accepted', 'rejected', 'listed_for_sale', 'sold'],
    default: 'pending'
  },
  
  // Physical Verification Details
  physicalVerification: {
    requested: { type: Boolean, default: false },
    requestedAt: Date,
    completed: { type: Boolean, default: false },
    completedAt: Date,
    notes: String
  },
  
  // Price Estimation Details
  priceEstimation: {
    amount: Number,
    reasons: [String],  // Array of reasons for price
    estimatedAt: Date,
    estimatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  
  // Legacy fields (for backward compatibility)
  estimatedPrice: {
    type: Number
  },
  priceReason: {
    type: String
  },
  
  // User Response
  userResponse: {
    agreed: Boolean,
    respondedAt: Date,
    disagreementReason: String
  },
  
  adminMessage: {
    type: String
  },
  rejectionReason: {
    type: String
  },
  verificationDate: {
    type: Date
  },
  verificationDeclineReason: {
    type: String
  },
  priceProposedAt: {
    type: Date
  },
  priceAcceptedAt: {
    type: Date
  },
  listedAt: {
    type: Date
  },
  soldAt: {
    type: Date
  },
  listedProductId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Laptop'
  },
  
  // Marketplace Listing Details
  marketplaceListing: {
    isListed: { type: Boolean, default: false },
    listedAt: Date,
    views: { type: Number, default: 0 },
    inquiries: { type: Number, default: 0 },
    finalPrice: Number,
    condition: String,
    highlights: [String],
    featured: { type: Boolean, default: false }
  },
  
  // User dismissal tracking (for sold/rejected)
  dismissed: { type: Boolean, default: false },
  dismissedAt: Date
}, {
  timestamps: true
});

module.exports = mongoose.model('SellRequest', sellRequestSchema);
