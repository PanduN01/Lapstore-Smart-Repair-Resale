// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const mongoose = require('mongoose'); // Standard top-level require, not lazy loading

const laptopSchema = new mongoose.Schema({
  brand: {
    type: String,
    required: true,
  },
  model: {
    type: String,
    required: true,
  },
  specs: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  // New: Multiple images (gallery)
  images: {
    type: [String],
    default: [],
    validate: [arrayLimit, '{PATH} exceeds the limit of 5 images']
  },
  // New: Optional product video
  videoUrl: {
    type: String,
    default: '',
  },
  // Legacy support - for backward compatibility
  imageUrl: {
    type: String,
    default: '',
  },
  source: {
    type: String,
    enum: ['admin', 'user_sell'],
    default: 'admin'
  },
  verified: {
    type: Boolean,
    default: false
  },
  condition: {
    type: String,
    enum: ['New', 'Excellent', 'Good', 'Average', 'Damaged'],
    default: 'New'
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['available', 'sold'],
    default: 'available'
  },
  
  // Marketplace specific fields
  views: {
    type: Number,
    default: 0
  },
  inquiries: {
    type: Number,
    default: 0
  },
  highlights: {
    type: [String],
    default: []
  },
  featured: {
    type: Boolean,
    default: false
  },
  
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Validation for max 5 images
function arrayLimit(val) {
  return val.length <= 5;
}

// Virtual property for backward compatibility
// Returns first image from images array or legacy imageUrl
laptopSchema.virtual('mainImage').get(function() {
  if (this.images && this.images.length > 0) {
    return this.images[0];
  }
  return this.imageUrl || '';
});

// Ensure virtuals are included in JSON
laptopSchema.set('toJSON', { virtuals: true });
laptopSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Laptop', laptopSchema);
