// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const mongoose = require('mongoose'); // Standard top-level require, not lazy loading

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  customerName: {
    type: String,
    required: true
  },
  customerEmail: {
    type: String,
    required: false
  },
  address: {
    fullName: String,
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pinCode: String,
    phone: String
  },
  items: [{
    laptopId: String,
    model: String,
    brand: String,
    specs: String,
    price: Number,
    quantity: Number,
    imageUrl: String
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
    default: 'Pending'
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
  paymentMethod: {
    type: String,
    enum: ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash on Delivery', 'Razorpay'],
    default: 'Cash on Delivery'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending'
  },
  paymentId: {
    type: String
  },
  contactPhone: String,
  contactEmail: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Initialize tracking steps before saving
orderSchema.pre('save', function(next) {
  if (this.isNew && this.trackingSteps.length === 0) {
    this.trackingSteps = [
      { step: 'Order Placed', completed: true, completedAt: new Date() },
      { step: 'Processing', completed: false },
      { step: 'Shipped', completed: false },
      { step: 'Out for Delivery', completed: false },
      { step: 'Delivered', completed: false }
    ];
    this.currentStep = 0;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
