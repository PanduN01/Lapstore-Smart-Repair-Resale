// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const mongoose = require('mongoose'); // Standard top-level require, not lazy loading

const userSchema = new mongoose.Schema({
  // Basic Auth Fields
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  
  // Role-based fields
  role: {
    type: String,
    enum: ['customer', 'technician', 'admin'],
    default: 'customer'
  },
  
  // Profile Completion
  profileProgress: {
    type: Number,
    default: 0
  },
  profileCompletion: {
    type: Number,
    default: 0
  },
  
  // ============================================
  // PROFILE SECTIONS - CUSTOMER STRUCTURE
  // ============================================
  profileSections: {
    type: mongoose.Schema.Types.Mixed,
    default: function() {
      if (this.role === 'technician') {
        return {
          personal: { completed: false, weight: 25 },
          contact: { completed: false, weight: 25 },
          professional: { completed: false, weight: 30 },
          bank: { completed: false, weight: 20 }
        };
      } else {
        return {
          basicInfo: false,
          contactVerification: false,
          address: false,
          preferences: false,
          profilePhoto: false,
          security: false
        };
      }
    }
  },
  
  // Verification Status
  emailVerified: {
    type: Boolean,
    default: false
  },
  mobileVerified: {
    type: Boolean,
    default: false
  },
  isProfileVerified: {
    type: Boolean,
    default: false
  },
  twoFAEnabled: {
    type: Boolean,
    default: false
  },
  
  // OTP for verification
  emailOTP: String,
  emailOTPExpiry: Date,
  mobileOTP: String,
  mobileOTPExpiry: Date,
  
  // Password Reset
  resetToken: String,
  resetTokenExpiry: Date,
  passwordChangedAt: Date,
  
  // ============ CUSTOMER PROFILE FIELDS ============
  
  // Section 1: Basic Info (20%)
  profilePhoto: String,
  dateOfBirth: Date,
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer-not-to-say']
  },
  
  // Section 2: Contact Verification (30%)
  phone: {
    type: String,
    trim: true
  },
  mobile: {
    type: String,
    trim: true
  },
  
  // Section 3: Address Details (20%)
  address: {
    street: String,
    addressLine: String,
    city: String,
    state: String,
    pincode: String
  },
  
  // Section 4: Security Setup (15%)
  securityQuestion: String,
  securityAnswer: String,
  
  // Section 5: Preferences (15%)
  preferredServiceType: {
    type: String,
    enum: ['in-store', 'home-service', 'both', '']
  },
  homeService: {
    type: Boolean,
    default: false
  },
  communicationPreference: {
    type: String,
    enum: ['email', 'sms', 'both', '']
  },
  
  // Device Information
  deviceInfo: {
    brand: String,
    laptopModel: String,
    operatingSystem: String,
    purchaseYear: Number
  },
  
  // Preferences (Simplified)
  preferences: {
    serviceType: String,
    contactMethod: String
  },
  
  // ============ TECHNICIAN PROFILE FIELDS ============
  
  // Section 1: Personal Info (15%)
  governmentId: String,
  selfieWithId: String,
  qualification: String,
  
  // Approval Status
  isApproved: {
    type: Boolean,
    default: false
  },
  
  // Profile Completion Status
  profileCompleted: {
    type: Boolean,
    default: false
  },
  
  // Request Status for technicians
  requestStatus: {
    type: String,
    enum: ["pending", "approved", "rejected", "incomplete", "ready_for_review"],
    default: "incomplete"
  },
  
  // Section 3: Professional Details (25%)
  yearsOfExperience: Number,
  specialization: [String],
  resume: String,
  documents: [String],
  
  // Section 5: Bank & Payment Setup (20%)
  bankAccount: String,
  ifscCode: String,
  upiId: String,
  panCard: String,
  
  // Account Status (for deactivation)
  accountStatus: {
    type: String,
    enum: ['active', 'deactivated'],
    default: 'active'
  },
  
  // Timestamps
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
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes for performance
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1, requestStatus: 1 });
userSchema.index({ role: 1, isApproved: 1 });
userSchema.index({ mobile: 1 });

module.exports = mongoose.model('User', userSchema);
