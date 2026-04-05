const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { calculateProfileCompletion } = require('../utils/profileCompletion');
const { sendOTP } = require('../services/smsService');
const { sendOTPEmail, sendResetPasswordEmail, sendWelcomeEmail } = require('../services/emailService');
const cloudinary = require('../config/cloudinary.config');
const { 
  generateOTP, 
  hashOTP, 
  verifyOTP, 
  getOTPExpiry, 
  checkRateLimit, 
  updateRateLimit,
  validateMobile 
} = require('../utils/otpUtils');

// ============================================
// MIGRATION HELPER - Fix old boolean profileSections
// ============================================
const migrateProfileSections = (user) => {
  // If profileSections is undefined, create new structure
  if (!user.profileSections) {
    user.profileSections = {
      personal: { completed: false, weight: 25 },
      contact: { completed: false, weight: 25 },
      professional: { completed: false, weight: 30 },
      bank: { completed: false, weight: 20 }
    };
    return user.profileSections;
  }
  
  // If profileSections is a boolean (old format like: true/false), migrate to new format
  if (typeof user.profileSections === 'boolean') {
    const oldValue = user.profileSections;
    user.profileSections = {
      personal: { completed: oldValue, weight: 25 },
      contact: { completed: oldValue, weight: 25 },
      professional: { completed: oldValue, weight: 30 },
      bank: { completed: oldValue, weight: 20 }
    };
    return user.profileSections;
  }
  
  // If profileSections has boolean values (old format like: { personal: true, contact: true })
  if (typeof user.profileSections.personal === 'boolean') {
    const oldPersonal = user.profileSections.personal;
    const oldContact = user.profileSections.contact;
    const oldProfessional = user.profileSections.professional;
    const oldBank = user.profileSections.bank;
    
    user.profileSections = {
      personal: { completed: !!oldPersonal, weight: 25 },
      contact: { completed: !!oldContact, weight: 25 },
      professional: { completed: !!oldProfessional, weight: 30 },
      bank: { completed: !!oldBank, weight: 20 }
    };
    return user.profileSections;
  }
  
  // If profileSections is an object but some sections are booleans
  if (typeof user.profileSections.personal === 'boolean') {
    user.profileSections.personal = { 
      completed: !!user.profileSections.personal, 
      weight: 25 
    };
  }
  if (typeof user.profileSections.contact === 'boolean') {
    user.profileSections.contact = { 
      completed: !!user.profileSections.contact, 
      weight: 25 
    };
  }
  if (typeof user.profileSections.professional === 'boolean') {
    user.profileSections.professional = { 
      completed: !!user.profileSections.professional, 
      weight: 30 
    };
  }
  if (typeof user.profileSections.bank === 'boolean') {
    user.profileSections.bank = { 
      completed: !!user.profileSections.bank, 
      weight: 20 
    };
  }
  
  // Ensure all sections have completed and weight properties
  if (!user.profileSections.personal) {
    user.profileSections.personal = { completed: false, weight: 25 };
  }
  if (!user.profileSections.contact) {
    user.profileSections.contact = { completed: false, weight: 25 };
  }
  if (!user.profileSections.professional) {
    user.profileSections.professional = { completed: false, weight: 30 };
  }
  if (!user.profileSections.bank) {
    user.profileSections.bank = { completed: false, weight: 20 };
  }
  
  return user.profileSections;
};

// ============================================
// RECALCULATE PROFILE COMPLETION
// ============================================
const recalculateProfileCompletion = (user) => {
  // Ensure profileSections exists with correct structure
  migrateProfileSections(user);
  
  let progress = 0;
  
  // Add weight for each completed section
  if (user.profileSections.personal?.completed) {
    progress += user.profileSections.personal.weight || 25;
  }
  if (user.profileSections.contact?.completed) {
    progress += user.profileSections.contact.weight || 25;
  }
  if (user.profileSections.professional?.completed) {
    progress += user.profileSections.professional.weight || 30;
  }
  if (user.profileSections.bank?.completed) {
    progress += user.profileSections.bank.weight || 20;
  }
  
  user.profileCompletion = progress;
  user.profileProgress = progress;
  return progress;
};

// ============================================
// SIGNUP EMAIL VERIFICATION (OTP)
// ============================================
// In-memory store for signup OTPs (cleared on server restart - acceptable for signup flow)
const signupOTPs = new Map();

// Cleanup expired OTPs every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of signupOTPs.entries()) {
    if (now > data.expiresAt) signupOTPs.delete(key);
  }
}, 10 * 60 * 1000);

exports.sendSignupOTP = async (req, res) => {
  const { email } = req.body;
  
  if (!email) return res.status(400).json({ message: 'Email is required' });
  
  // Basic email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' });
  }
  
  try {
    // Check if email already registered
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'This email is already registered. Please login instead.' });
    }
    
    // Rate limit: max 3 OTPs per email per 15 minutes
    const key = email.toLowerCase();
    const existing = signupOTPs.get(key);
    if (existing && existing.attempts >= 3 && (Date.now() - existing.firstAttempt) < 15 * 60 * 1000) {
      return res.status(429).json({ message: 'Too many OTP requests. Please try again after 15 minutes.' });
    }
    
    // Generate 6-digit OTP
    const otp = generateOTP();
    const hashedOtp = hashOTP(otp);
    
    // Store OTP with 5-minute expiry
    signupOTPs.set(key, {
      hashedOtp,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: (existing && (Date.now() - (existing.firstAttempt || 0)) < 15 * 60 * 1000) ? (existing.attempts || 0) + 1 : 1,
      firstAttempt: (existing && (Date.now() - (existing.firstAttempt || 0)) < 15 * 60 * 1000) ? existing.firstAttempt : Date.now(),
      verified: false
    });
    
    // Send OTP to email
    await sendOTPEmail(email, otp, 'verification');
    
    console.log(`✅ Signup OTP sent to: ${email}`);
    res.json({ message: 'Verification code sent to your email. Please check your inbox.' });
  } catch (error) {
    console.error('❌ Send signup OTP error:', error);
    
    // If email sending fails, it likely means the email doesn't exist
    if (error.code === 'EENVELOPE' || error.responseCode === 550 || error.responseCode === 553) {
      return res.status(400).json({ message: 'This email address does not exist. Please use a valid email.' });
    }
    
    res.status(500).json({ message: 'Failed to send verification email. Please check if the email is valid.' });
  }
};

exports.verifySignupOTP = async (req, res) => {
  const { email, otp } = req.body;
  
  if (!email || !otp) return res.status(400).json({ message: 'Email and OTP are required' });
  
  const key = email.toLowerCase();
  const stored = signupOTPs.get(key);
  
  if (!stored) {
    return res.status(400).json({ message: 'No OTP found for this email. Please request a new one.' });
  }
  
  if (Date.now() > stored.expiresAt) {
    signupOTPs.delete(key);
    return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
  }
  
  const isValid = verifyOTP(otp, stored.hashedOtp, true);
  if (!isValid) {
    return res.status(400).json({ message: 'Invalid OTP. Please try again.' });
  }
  
  // Mark as verified
  stored.verified = true;
  signupOTPs.set(key, stored);
  
  console.log(`✅ Signup OTP verified for: ${email}`);
  res.json({ message: 'Email verified successfully!', verified: true });
};

// Helper: Check if email was verified via OTP
const isEmailVerified = (email) => {
  const stored = signupOTPs.get(email.toLowerCase());
  return stored && stored.verified && Date.now() <= stored.expiresAt + 10 * 60 * 1000; // 10 min grace after verification
};

// ============================================
// REGISTER CUSTOMER
// ============================================
exports.registerUser = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    // Verify email was OTP-verified
    if (!isEmailVerified(email)) {
      return res.status(400).json({ message: 'Please verify your email first before registering.' });
    }
    
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'User already exists' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ 
      name, 
      email, 
      password: hashedPassword, 
      role: 'customer',
      profileProgress: 0,
      profileSections: {
        basicInfo: false,
        contactVerification: false,
        address: false,
        preferences: false,
        profilePhoto: false,
        security: false
      }
    });
    await newUser.save();
    // Clean up OTP entry after successful registration
    signupOTPs.delete(email.toLowerCase());
    
    // Send welcome email (non-blocking)
    try { await sendWelcomeEmail(email, name, 'customer'); } catch (e) { console.error('Welcome email failed:', e.message); }
    
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Signup failed', error: err.message });
  }
};

// ============================================
// REGISTER TECHNICIAN
// ============================================
exports.registerTechnician = async (req, res) => {
  const { name, email, password, phone, skills, experience, qualification } = req.body;
  
  if (!name || !email || !password || !phone) {
    return res.status(400).json({ message: 'All required fields must be filled' });
  }
  
  // Verify email was OTP-verified
  if (!isEmailVerified(email)) {
    return res.status(400).json({ message: 'Please verify your email first before registering.' });
  }
  
  try {
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'User already exists' });
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ 
      name, email, password: hashedPassword, mobile: phone,
      role: 'technician',
      specialization: skills ? skills.split(',').map(s => s.trim()) : [],
      yearsOfExperience: experience ? parseInt(experience) : 0,
      qualification: qualification || '',
      isApproved: false, 
      requestStatus: 'pending', 
      profileCompleted: false,
      profileSections: {
        personal: { completed: false, weight: 25 },
        contact: { completed: false, weight: 25 },
        professional: { completed: false, weight: 30 },
        bank: { completed: false, weight: 20 }
      }
    });
    
    await newUser.save();
    // Clean up OTP entry after successful registration
    signupOTPs.delete(email.toLowerCase());
    
    // Send welcome email (non-blocking)
    try { await sendWelcomeEmail(email, name, 'technician'); } catch (e) { console.error('Welcome email failed:', e.message); }
    
    res.status(201).json({ message: 'Technician registered successfully. Please complete your profile and wait for admin approval.' });
  } catch (err) {
    res.status(500).json({ message: 'Signup failed', error: err.message });
  }
};

// ============================================
// LOGIN
// ============================================
exports.loginUser = async (req, res) => {
  console.log('🔐 LOGIN HIT - body:', req.body);
  
  const { email, password } = req.body;
  
  if (!email || !password) {
    console.log('❌ LOGIN RESPONSE: 400 - Missing email or password');
    return res.status(400).json({ message: 'Please provide both email and password' });
  }
  
  try {
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ LOGIN RESPONSE: 400 - User not found');
      return res.status(400).json({ message: 'Invalid email or password' });
    }
    
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log('❌ LOGIN RESPONSE: 400 - Password mismatch');
      return res.status(400).json({ message: 'Invalid email or password' });
    }
    
    if (!process.env.JWT_ACCESS_SECRET) {
      console.error('❌ JWT_ACCESS_SECRET is not defined in .env file');
      console.log('❌ LOGIN RESPONSE: 500 - JWT_ACCESS_SECRET missing');
      return res.status(500).json({ message: 'Server configuration error. Please contact admin.' });
    }
    
    if (!process.env.JWT_REFRESH_SECRET) {
      console.error('❌ JWT_REFRESH_SECRET is not defined in .env file');
      console.log('❌ LOGIN RESPONSE: 500 - JWT_REFRESH_SECRET missing');
      return res.status(500).json({ message: 'Server configuration error. Please contact admin.' });
    }
    
    // Fix profileSections if needed using direct MongoDB update
    if (user.role === 'technician') {
      const needsFix = !user.profileSections || 
                       typeof user.profileSections.personal === 'boolean' ||
                       typeof user.profileSections.contact === 'boolean' ||
                       typeof user.profileSections.professional === 'boolean' ||
                       typeof user.profileSections.bank === 'boolean';
      
      if (needsFix) {
        await User.updateOne(
          { _id: user._id },
          { $unset: { profileSections: "" } }
        );
        await User.updateOne(
          { _id: user._id },
          {
            $set: {
              profileSections: {
                personal: { completed: false, weight: 25 },
                contact: { completed: false, weight: 25 },
                professional: { completed: false, weight: 30 },
                bank: { completed: false, weight: 20 }
              },
              profileCompletion: 0
            }
          }
        );
        // Reload user
        const updatedUser = await User.findById(user._id);
        Object.assign(user, updatedUser.toObject());
      }
    }
    
    // Calculate profile completion using simplified function
    const percentage = user.role === 'technician' ? 
      calculateProfileCompletion(user.profileSections) : 
      calculateCustomerProfileCompletion(user);
    
    // Update in database
    if (user.role === 'customer') {
      user.profileProgress = percentage;
      await user.save();
    }
    
    // Initialize customer profile sections if not exists or is old format
    if (user.role === 'customer') {
      if (!user.profileSections || typeof user.profileSections !== 'object' || 
          user.profileSections.personal !== undefined) {
        user.profileSections = {
          basicInfo: false,
          contactVerification: false,
          address: false,
          preferences: false,
          profilePhoto: false,
          security: false
        };
        user.profileProgress = 0;
        await user.save();
      }
    }
    
    const userData = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      role: user.role || 'customer',
      profileProgress: user.profileProgress || 0,
      profileCompletion: percentage,
      requestStatus: user.requestStatus || 'pending',
      isApproved: user.isApproved || false,
      profileCompleted: user.profileCompleted || false
    };
    
    const accessToken = jwt.sign(
      { userId: user._id, isAdmin: user.isAdmin, role: user.role || 'customer' },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: '15m' }
    );
    
    const refreshToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );
    
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    
    if (user.role === 'technician') {
      // Check if account is deactivated FIRST
      if (user.accountStatus === 'deactivated') {
        console.log('❌ LOGIN RESPONSE: 403 - Technician account deactivated');
        return res.status(403).json({ 
          message: 'Your account has been deactivated by the admin.', 
          accountDeactivated: true,
          redirectTo: '/account-deactivated',
          user: {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: 'technician',
            accountStatus: 'deactivated'
          }
        });
      }
      
      if (user.requestStatus === 'rejected') {
        console.log('❌ LOGIN RESPONSE: 403 - Technician rejected');
        return res.status(403).json({ message: 'Your request was rejected. Contact admin.', requestStatus: 'rejected', role: 'technician' });
      }
      if (user.isApproved === true && user.requestStatus === 'approved') {
        console.log('✅ LOGIN RESPONSE: 200 - Technician approved, redirecting to dashboard');
        return res.json({ token: accessToken, user: userData, redirectTo: '/technician/dashboard' });
      }
      console.log('✅ LOGIN RESPONSE: 200 - Technician pending, redirecting to profile-progress');
      return res.json({ token: accessToken, user: userData, redirectTo: '/technician/profile-progress' });
    }
    
    if (user.isAdmin || user.role === 'admin') {
      console.log('✅ LOGIN RESPONSE: 200 - Admin login, redirecting to admin dashboard');
      return res.json({ token: accessToken, user: userData, redirectTo: '/admin/dashboard' });
    }
    
    console.log('✅ LOGIN RESPONSE: 200 - Customer login successful');
    res.json({ token: accessToken, user: userData, redirectTo: percentage < 70 ? '/profile-progress' : '/dashboard' });
  } catch (err) {
    console.error('❌ LOGIN ERROR:', err);
    console.log('❌ LOGIN RESPONSE: 500 - Server error');
    res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

// ============================================
// GET PROFILE - SIMPLIFIED
// ============================================
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    console.log('📊 getProfile - User role:', user.role);
    console.log('📊 getProfile - Current profileSections:', JSON.stringify(user.profileSections));
    
    // Calculate fresh profile completion from database data
    let profileCompletion = 0;
    let profileSections = {};
    
    if (user.role === 'customer') {
      profileCompletion = calculateCustomerProfileCompletion(user);
      user.profileProgress = profileCompletion;
      
      // Initialize customer profile sections if not exists
      if (!user.profileSections || typeof user.profileSections !== 'object') {
        user.profileSections = {
          basicInfo: false,
          contactVerification: false,
          address: false,
          preferences: false,
          profilePhoto: false,
          security: false
        };
      }
      
      // Update section completion status
      updateCustomerSectionCompletion(user);
      profileSections = user.profileSections;
      
      console.log('📊 getProfile - Calculated profileCompletion:', profileCompletion);
      console.log('📊 getProfile - Updated profileSections:', JSON.stringify(profileSections));
      
      await user.save();
    } else if (user.role === 'technician') {
      // Fix profileSections if needed
      const needsFix = !user.profileSections || 
                       typeof user.profileSections.personal === 'boolean';
      
      if (needsFix) {
        await User.updateOne(
          { _id: user._id },
          { $unset: { profileSections: "" } }
        );
        await User.updateOne(
          { _id: user._id },
          {
            $set: {
              profileSections: {
                personal: { completed: false, weight: 25 },
                contact: { completed: false, weight: 25 },
                professional: { completed: false, weight: 30 },
                bank: { completed: false, weight: 20 }
              },
              profileCompletion: 0
            }
          }
        );
        const updatedUser = await User.findById(user._id);
        Object.assign(user, updatedUser.toObject());
      }
      
      profileCompletion = recalculateProfileCompletion(user);
      profileSections = user.profileSections;
      user.markModified('profileSections');
      await user.save();
    }
    
    // Return user data without password
    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone || user.mobile,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      address: user.address,
      profilePhoto: user.profilePhoto,
      communicationPreference: user.communicationPreference,
      preferredServiceType: user.preferredServiceType,
      emailVerified: user.emailVerified,
      mobileVerified: user.mobileVerified,
      isProfileVerified: user.isProfileVerified,
      role: user.role,
      profileProgress: user.profileProgress || profileCompletion,
      profileCompletion: profileCompletion,
      profileSections: profileSections
    };
    
    res.json({ 
      user: userResponse, 
      profileCompletion: profileCompletion,
      profileSections: profileSections
    });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

// ============================================
// SIMPLIFIED PROFILE COMPLETION CALCULATION
// Single source of truth - used everywhere
// Total = 100%
// Basic Information → 20%
// Contact Information → 15%
// Address Information → 25%
// Preferences → 15%
// Profile Photo → 10%
// Account Security → 15%
// ============================================
const calculateCustomerProfileCompletion = (user) => {
  let progress = 0;
  
  // Basic Information → 30% (name, dateOfBirth, gender, phone)
  if (user.name && user.dateOfBirth && user.gender && (user.phone || user.mobile)) {
    progress += 30;
  }
  
  // Contact Verification → 20% (emailVerified AND mobileVerified)
  if (user.emailVerified && user.mobileVerified) {
    progress += 20;
  }
  
  // Address Information → 20% (street, city, state, pincode)
  if (user.address?.street && user.address?.city && user.address?.state && user.address?.pincode) {
    progress += 20;
  }
  
  // Profile Photo → 15%
  if (user.profilePhoto) {
    progress += 15;
  }
  
  // Preferences → 15% (preferredServiceType, communicationPreference)
  if (user.preferredServiceType && user.communicationPreference) {
    progress += 15;
  }
  
  return progress;
};

// Alias for backward compatibility
const calculateCustomerProfileDashboardProgress = calculateCustomerProfileCompletion;

// ============================================
// CALCULATE CUSTOMER PROFILE COMPLETION (NEW STRUCTURE)
// ============================================
const calculateCustomerProfileProgress = (user) => {
  let progress = 0;
  
  // Basic Information - 20%
  if (user.profileSections.basicInfo) progress += 20;
  
  // Contact Verification - 15%
  if (user.profileSections.contactVerification) progress += 15;
  
  // Address Information - 25%
  if (user.profileSections.address) progress += 25;
  
  // Preferences - 15%
  if (user.profileSections.preferences) progress += 15;
  
  // Profile Photo - 10%
  if (user.profileSections.profilePhoto) progress += 10;
  
  // Account Security - 15%
  if (user.profileSections.security) progress += 15;
  
  return progress;
};

// ============================================
// CHECK AND UPDATE SECTION COMPLETION
// ============================================
const updateCustomerSectionCompletion = (user) => {
  // Basic Information (name, dateOfBirth, gender, phone)
  user.profileSections.basicInfo = !!(
    user.name && 
    user.dateOfBirth && 
    user.gender && 
    (user.phone || user.mobile)
  );
  
  // Contact Verification (emailVerified AND mobileVerified)
  user.profileSections.contactVerification = !!(
    user.emailVerified && user.mobileVerified
  );
  
  // Address Information (street, city, state, pincode)
  user.profileSections.address = !!(
    user.address?.street && 
    user.address?.city && 
    user.address?.state && 
    user.address?.pincode
  );
  
  // Preferences (preferredServiceType, communicationPreference)
  user.profileSections.preferences = !!(
    user.preferredServiceType && 
    user.communicationPreference
  );
  
  // Profile Photo
  user.profileSections.profilePhoto = !!(user.profilePhoto);
  
  // Account Security (user has changed their password at least once)
  user.profileSections.security = !!(user.passwordChangedAt);
};



// ============================================
// UPDATE PROFILE - SIMPLIFIED
// ============================================
exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const updates = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    const allowedFields = [
      'name', 'profilePhoto', 'dateOfBirth', 'gender', 'mobile', 'phone', 
      'address', 'communicationPreference', 'preferredServiceType'
    ];
    
    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        if (field === 'address' && typeof updates[field] === 'object') {
          user.address = { ...user.address, ...updates[field] };
        } else {
          user[field] = updates[field];
        }
      }
    });
    
    // Recalculate profile completion
    let profileCompletion = 0;
    
    if (user.role === 'customer') {
      // Update section completion flags first
      if (!user.profileSections || typeof user.profileSections !== 'object') {
        user.profileSections = {
          basicInfo: false,
          contactVerification: false,
          address: false,
          preferences: false,
          profilePhoto: false,
          security: false
        };
      }
      updateCustomerSectionCompletion(user);
      profileCompletion = calculateCustomerProfileCompletion(user);
      user.profileProgress = profileCompletion;
      user.markModified('profileSections');
    } else if (user.role === 'technician') {
      migrateProfileSections(user);
      profileCompletion = recalculateProfileCompletion(user);
      user.markModified('profileSections');
    }
    
    await user.save();
    
    res.json({ 
      success: true,
      message: 'Profile updated successfully', 
      profileCompletion,
      profileProgress: user.profileProgress || profileCompletion,
      profileSections: user.profileSections,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePhoto: user.profilePhoto,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        phone: user.phone || user.mobile,
        address: user.address,
        emailVerified: user.emailVerified,
        mobileVerified: user.mobileVerified,
        preferredServiceType: user.preferredServiceType,
        communicationPreference: user.communicationPreference
      }
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

// ============================================
// GET PROFILE COMPLETION
// ============================================
exports.getProfileCompletion = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    migrateProfileSections(user);
    const percentage = recalculateProfileCompletion(user);
    res.json({ profileCompletion: percentage, profileSections: user.profileSections });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// SEND EMAIL OTP
// ============================================
exports.sendEmailOTP = async (req, res) => {
  try {
    const userId = req.user.userId;
    const rateCheck = checkRateLimit(userId, 'email');
    if (!rateCheck.allowed) return res.status(429).json({ message: `Please wait ${rateCheck.remainingTime} seconds` });
    
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.emailVerified) return res.status(400).json({ message: 'Email is already verified' });
    
    const otp = generateOTP();
    user.emailOTP = hashOTP(otp);
    user.emailOTPExpiry = getOTPExpiry();
    await user.save();
    
    console.log(`Email OTP: ${otp}`);
    await sendOTPEmail(user.email, otp, 'verification');
    updateRateLimit(userId, 'email');
    
    res.json({ message: 'OTP sent to your email', email: user.email, expiresIn: 300 });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// VERIFY EMAIL
// ============================================
exports.verifyEmail = async (req, res) => {
  try {
    const { otp } = req.body;
    const userId = req.user.userId;
    
    if (!otp) return res.status(400).json({ message: 'Please provide the OTP' });
    
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.emailVerified) return res.status(400).json({ message: 'Email is already verified' });
    if (!user.emailOTP || !user.emailOTPExpiry) return res.status(400).json({ message: 'No OTP found' });
    
    const isValid = verifyOTP(otp, user.emailOTP, true);
    if (!isValid) return res.status(400).json({ message: 'Invalid OTP' });
    if (user.emailOTPExpiry < new Date()) return res.status(400).json({ message: 'OTP expired' });
    
    user.emailVerified = true;
    user.emailOTP = undefined;
    user.emailOTPExpiry = undefined;
    
    // Update contact section completion for technicians
    if (user.role === 'technician') {
      migrateProfileSections(user);
      user.profileSections.contact.completed = !!(user.emailVerified && user.mobileVerified);
      recalculateProfileCompletion(user);
      user.markModified('profileSections');
    }
    
    // Update contact verification for customers
    if (user.role === 'customer') {
      updateCustomerSectionCompletion(user);
      user.profileProgress = calculateCustomerProfileProgress(user);
    }
    
    await user.save();
    
    res.json({ 
      message: 'Email verified successfully', 
      emailVerified: true, 
      profileProgress: user.profileProgress,
      profileCompletion: user.profileCompletion,
      profileSections: user.profileSections
    });
  } catch (err) {
    console.error('Verify email error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// SEND MOBILE OTP
// ============================================
exports.sendMobileOTP = async (req, res) => {
  try {
    const { mobile } = req.body;
    const userId = req.user.userId;
    const rateCheck = checkRateLimit(userId, 'mobile');
    if (!rateCheck.allowed) return res.status(429).json({ message: `Please wait ${rateCheck.remainingTime} seconds` });
    
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (mobile && mobile !== user.mobile) {
      if (!validateMobile(mobile)) return res.status(400).json({ message: 'Invalid mobile number' });
      user.mobile = mobile;
      user.mobileVerified = false;
    }
    
    if (!user.mobile || !validateMobile(user.mobile)) return res.status(400).json({ message: 'Invalid mobile number' });
    if (user.mobileVerified) return res.status(400).json({ message: 'Mobile already verified' });
    
    const otp = generateOTP();
    user.mobileOTP = hashOTP(otp);
    user.mobileOTPExpiry = getOTPExpiry();
    await user.save();
    
    console.log(`Mobile OTP: ${otp}`);
    await sendOTP(user.mobile, otp);
    updateRateLimit(userId, 'mobile');
    
    res.json({ message: 'OTP sent to your mobile', mobile: user.mobile, expiresIn: 300 });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// VERIFY MOBILE
// ============================================
exports.verifyMobile = async (req, res) => {
  try {
    const { otp } = req.body;
    const userId = req.user.userId;
    
    if (!otp) return res.status(400).json({ message: 'Please provide the OTP' });
    
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.mobileVerified) return res.status(400).json({ message: 'Mobile already verified' });
    if (!user.mobileOTP || !user.mobileOTPExpiry) return res.status(400).json({ message: 'No OTP found' });
    
    const isValid = verifyOTP(otp, user.mobileOTP, true);
    if (!isValid) return res.status(400).json({ message: 'Invalid OTP' });
    if (user.mobileOTPExpiry < new Date()) return res.status(400).json({ message: 'OTP expired' });
    
    user.mobileVerified = true;
    user.mobileOTP = undefined;
    user.mobileOTPExpiry = undefined;
    
    // Update contact section completion for technicians
    if (user.role === 'technician') {
      migrateProfileSections(user);
      user.profileSections.contact.completed = !!(user.emailVerified && user.mobileVerified);
      recalculateProfileCompletion(user);
      user.markModified('profileSections');
    }
    
    // Update contact verification for customers
    if (user.role === 'customer') {
      updateCustomerSectionCompletion(user);
      user.profileProgress = calculateCustomerProfileProgress(user);
    }
    
    await user.save();
    
    res.json({ 
      message: 'Mobile verified successfully', 
      mobileVerified: true, 
      profileProgress: user.profileProgress,
      profileCompletion: user.profileCompletion,
      profileSections: user.profileSections
    });
  } catch (err) {
    console.error('Verify mobile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// CHANGE PASSWORD
// ============================================
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.userId;

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Check if new password is same as current (using hash comparison)
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({ message: 'New password must be different from current password' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.passwordChangedAt = new Date();

    // Update profile progress for customers
    if (user.role === 'customer') {
      // Ensure profileSections exists
      if (!user.profileSections) {
        user.profileSections = {
          basicInfo: false,
          contactVerification: false,
          address: false,
          preferences: false,
          profilePhoto: false,
          security: false
        };
      }
      
      // Recalculate using the same logic as getProfile
      user.profileProgress = calculateCustomerProfileDashboardProgress(user);
      user.markModified('profileSections');
      
      console.log('Password changed - Security section:', user.profileSections.security);
      console.log('Password changed - Progress:', user.profileProgress);
    }

    // Save user
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully',
      profileProgress: user.profileProgress,
      profileSections: user.profileSections
    });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// VERIFY USER PROFILE
// ============================================
exports.verifyUserProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if profile is 100% complete
    if (user.role === 'customer') {
      if (user.profileProgress < 100) {
        return res.status(400).json({ 
          message: 'Profile must be 100% complete to verify',
          profileProgress: user.profileProgress
        });
      }
    } else if (user.role === 'technician') {
      if (user.profileCompletion < 100) {
        return res.status(400).json({ 
          message: 'Profile must be 100% complete to verify',
          profileCompletion: user.profileCompletion
        });
      }
    }

    // Check if already verified
    if (user.isProfileVerified) {
      return res.status(400).json({ message: 'Profile is already verified' });
    }

    // Mark profile as verified
    user.isProfileVerified = true;
    await user.save();

    res.json({
      success: true,
      message: 'Profile Verified Successfully',
      isProfileVerified: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isProfileVerified: user.isProfileVerified,
        profileProgress: user.profileProgress,
        profileCompletion: user.profileCompletion
      }
    });
  } catch (err) {
    console.error('Verify profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// FORGOT PASSWORD
// ============================================
exports.forgotPassword = async (req, res) => {
  console.log('🔑 FORGOT PASSWORD - Request received');
  console.log('📧 Email:', req.body.email);
  
  const { email } = req.body;
  
  if (!email) {
    console.log('❌ No email provided');
    return res.status(400).json({ message: 'Email is required' });
  }
  
  try {
    console.log('🔍 Looking for user with email:', email);
    const user = await User.findOne({ email });
    
    if (!user) {
      console.log('⚠️ User not found, but returning success message for security');
      return res.status(200).json({ message: 'If an account exists, reset link will be sent' });
    }
    
    console.log('✅ User found:', user.email);
    console.log('🔐 Generating reset token...');
    
    const resetToken = crypto.randomBytes(32).toString('hex');
    console.log('✅ Reset token generated');
    
    user.resetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetTokenExpiry = Date.now() + 60 * 60 * 1000;
    
    console.log('💾 Saving user with reset token...');
    await user.save();
    console.log('✅ User saved successfully');
    
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetLink = `${frontendUrl}/reset-password/${resetToken}`;
    
    console.log('📧 Sending reset email to:', email);
    console.log('🔗 Reset link:', resetLink);
    
    try {
      await sendResetPasswordEmail(email, resetLink);
      console.log('✅ Reset email sent successfully');
    } catch (emailError) {
      console.error('❌ Email sending failed:', emailError);
      console.error('❌ Email error details:', emailError.message);
    }
    
    console.log('✅ Forgot password process completed');
    res.status(200).json({ message: 'Password reset link sent' });
  } catch (err) {
    console.error('❌ FORGOT PASSWORD ERROR:', err);
    console.error('❌ Error stack:', err.stack);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ============================================
// RESET PASSWORD
// ============================================
exports.resetPassword = async (req, res) => {
  console.log('🔐 RESET PASSWORD - Request received');
  console.log('🔑 Token:', req.params.token);
  
  const { token } = req.params;
  const { password } = req.body;
  
  if (!token || !password) {
    console.log('❌ Missing token or password');
    return res.status(400).json({ message: 'Token and password required' });
  }
  
  try {
    console.log('🔍 Hashing token and looking for user...');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({ 
      resetToken: hashedToken, 
      resetTokenExpiry: { $gt: Date.now() } 
    });
    
    if (!user) {
      console.log('❌ Invalid or expired token');
      return res.status(400).json({ message: 'Invalid or expired token' });
    }
    
    console.log('✅ User found, updating password...');
    user.password = await bcrypt.hash(password, 10);
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();
    
    console.log('✅ Password reset successful');
    res.status(200).json({ message: 'Password reset successful' });
  } catch (err) {
    console.error('❌ RESET PASSWORD ERROR:', err);
    console.error('❌ Error stack:', err.stack);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ============================================
// GET ALL USERS (ADMIN)
// ============================================
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.status(200).json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// DELETE USER (ADMIN)
// ============================================
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.isAdmin) return res.status(400).json({ message: 'Cannot delete admin' });
    await User.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// SUBMIT TECHNICIAN PROFILE FOR APPROVAL
// ============================================
exports.submitTechnicianProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId);
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'technician') return res.status(400).json({ message: 'Only technicians' });
    if (user.profileCompleted && user.requestStatus === 'pending') return res.status(400).json({ message: 'Already submitted' });
    if (user.requestStatus === 'approved') return res.status(400).json({ message: 'Already approved' });
    
    migrateProfileSections(user);
    const percentage = recalculateProfileCompletion(user);
    
    if (percentage < 100) return res.status(400).json({ message: 'Complete 100% first', profileCompletion: percentage });
    
    user.profileCompleted = true;
    user.requestStatus = 'pending';
    await user.save();
    
    res.status(200).json({ message: 'Submitted for approval', requestStatus: 'pending', profileCompleted: true, profileCompletion: percentage });
  } catch (err) {
    console.error('Submit profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Alias: verifyUserProfile delegates to the same submit logic
exports.verifyUserProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId);
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (user.role === 'technician') {
      if (user.requestStatus === 'approved') return res.status(400).json({ message: 'Already approved' });
      if (user.profileCompleted && user.requestStatus === 'pending') return res.status(400).json({ message: 'Verification request already submitted. Waiting for admin approval.' });
      
      migrateProfileSections(user);
      const percentage = recalculateProfileCompletion(user);
      
      if (percentage < 100) return res.status(400).json({ message: 'Complete all sections first', profileCompletion: percentage });
      
      user.profileCompleted = true;
      user.requestStatus = 'pending';
      user.isProfileVerified = true;
      user.markModified('profileSections');
      await user.save();
      
      return res.status(200).json({
        message: 'Verification request submitted! Admin will review your profile shortly.',
        requestStatus: 'pending',
        profileCompleted: true,
        isProfileVerified: true,
        profileCompletion: percentage
      });
    }
    
    // For customers
    user.isProfileVerified = true;
    await user.save();
    res.status(200).json({ message: 'Profile verified successfully!', isProfileVerified: true });
  } catch (err) {
    console.error('Verify profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// UPLOAD TECHNICIAN DOCUMENTS
// ============================================
exports.uploadTechnicianDocuments = async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId);
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'technician') return res.status(400).json({ message: 'Only technicians' });
    if (!req.files || req.files.length === 0) return res.status(400).json({ message: 'No files uploaded' });
    if (req.files.length > 5) return res.status(400).json({ message: 'Max 5 files' });
    
    user.documents = req.files.map(file => `/uploads/documents/${file.filename}`);
    
    // Migrate and update professional completion
    migrateProfileSections(user);
    user.profileSections.professional.completed = !!(
      user.yearsOfExperience && 
      user.specialization && 
      user.specialization.length > 0 && 
      user.documents && 
      user.documents.length > 0
    );
    recalculateProfileCompletion(user);
    user.markModified('profileSections');
    await user.save();
    
    res.status(200).json({ 
      message: 'Documents uploaded', 
      documents: user.documents, 
      profileCompletion: user.profileCompletion,
      profileProgress: user.profileProgress,
      profileSections: user.profileSections
    });
  } catch (err) {
    console.error('Upload documents error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ============================================
// UPDATE PERSONAL INFO (for technicians)
// ============================================
exports.updateTechnicianPersonal = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { name, dateOfBirth, gender, mobile, profilePhoto } = req.body;
    
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role !== 'technician') return res.status(400).json({ message: "Only technicians" });
    
    // Save fields
    if (name !== undefined) user.name = name;
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
    if (gender !== undefined) user.gender = gender;
    if (mobile !== undefined) user.mobile = mobile;
    if (profilePhoto !== undefined) user.profilePhoto = profilePhoto;
    
    // Migrate and update personal completion
    migrateProfileSections(user);
    user.profileSections.personal.completed = !!(
      user.name && user.dateOfBirth && user.gender && user.mobile
    );
    recalculateProfileCompletion(user);
    user.markModified('profileSections');
    await user.save();
    
    res.status(200).json({
      message: "Personal info saved successfully!",
      profileCompletion: user.profileCompletion,
      profileProgress: user.profileProgress,
      profileSections: user.profileSections,
      user: {
        name: user.name,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        mobile: user.mobile,
        profilePhoto: user.profilePhoto
      }
    });
  } catch (error) {
    console.error("updatePersonal error:", error);
    res.status(500).json({ message: error.message });
  }
};

// ============================================
// UPDATE PROFESSIONAL DETAILS (for technicians)
// ============================================
exports.updateTechnicianProfessional = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { yearsOfExperience, specialization, resume } = req.body;
    
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role !== 'technician') return res.status(400).json({ message: "Only technicians" });
    
    if (yearsOfExperience !== undefined) user.yearsOfExperience = yearsOfExperience;
    if (specialization !== undefined) {
      user.specialization = Array.isArray(specialization) ? specialization : specialization.split(',').map(s => s.trim());
    }
    if (resume !== undefined) user.resume = resume;
    
    // Migrate and update professional completion
    migrateProfileSections(user);
    user.profileSections.professional.completed = !!(
      user.yearsOfExperience && 
      user.specialization && 
      user.specialization.length > 0 && 
      user.documents && 
      user.documents.length > 0
    );
    user.profileSections.contact.completed = !!(user.emailVerified && user.mobileVerified);
    recalculateProfileCompletion(user);
    user.markModified('profileSections');
    await user.save();
    
    res.status(200).json({
      message: "Professional details saved successfully!",
      profileCompletion: user.profileCompletion,
      profileProgress: user.profileProgress,
      profileSections: user.profileSections
    });
  } catch (error) {
    console.error("updateProfessional error:", error);
    res.status(500).json({ message: error.message });
  }
};

// ============================================
// UPDATE BANK DETAILS (for technicians)
// ============================================
exports.updateTechnicianBank = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { bankAccount, ifscCode, upiId, panCard } = req.body;
    
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role !== 'technician') return res.status(400).json({ message: "Only technicians" });
    
    if (bankAccount !== undefined) user.bankAccount = bankAccount;
    if (ifscCode !== undefined) user.ifscCode = ifscCode;
    if (upiId !== undefined) user.upiId = upiId;
    if (panCard !== undefined) user.panCard = panCard;
    
    // Migrate and update bank completion
    migrateProfileSections(user);
    user.profileSections.bank.completed = !!(user.bankAccount && user.ifscCode);
    user.profileSections.contact.completed = !!(user.emailVerified && user.mobileVerified);
    recalculateProfileCompletion(user);
    user.markModified('profileSections');
    await user.save();
    
    res.status(200).json({
      message: "Bank details saved successfully!",
      profileCompletion: user.profileCompletion,
      profileProgress: user.profileProgress,
      profileSections: user.profileSections
    });
  } catch (error) {
    console.error("updateBank error:", error);
    res.status(500).json({ message: error.message });
  }
};

// ============================================
// UPLOAD PROFILE PHOTO
// ============================================
exports.uploadProfilePhoto = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    console.log('📸 Upload Profile Photo - User ID:', userId);
    
    // Check if file data is in body (base64) or as multipart file
    if (!req.body.profilePhoto && !req.file) {
      return res.status(400).json({ message: 'No photo provided' });
    }
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Check if Cloudinary is configured
    const cloudinaryConfigured = process.env.CLOUDINARY_CLOUD_NAME && 
        process.env.CLOUDINARY_API_KEY && 
        process.env.CLOUDINARY_API_SECRET &&
        process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name_here';
    
    let photoUrl;
    
    if (cloudinaryConfigured) {
      // ── CLOUDINARY UPLOAD ──
      if (req.body.profilePhoto && req.body.profilePhoto.startsWith('data:image')) {
        console.log('📸 Uploading base64 image to Cloudinary...');
        try {
          const uploadResult = await cloudinary.uploader.upload(req.body.profilePhoto, {
            folder: 'profile_photos',
            transformation: [
              { width: 500, height: 500, crop: 'fill', gravity: 'face' },
              { quality: 'auto' }
            ]
          });
          photoUrl = uploadResult.secure_url;
          console.log('✅ Cloudinary upload successful:', photoUrl);
        } catch (cloudinaryError) {
          console.error('❌ Cloudinary upload error:', cloudinaryError);
          return res.status(500).json({ message: 'Failed to upload to Cloudinary', error: cloudinaryError.message });
        }
      } else if (req.file) {
        console.log('📸 Uploading file to Cloudinary...');
        try {
          const uploadResult = await cloudinary.uploader.upload(req.file.path, {
            folder: 'profile_photos',
            transformation: [
              { width: 500, height: 500, crop: 'fill', gravity: 'face' },
              { quality: 'auto' }
            ]
          });
          photoUrl = uploadResult.secure_url;
          console.log('✅ Cloudinary upload successful:', photoUrl);
        } catch (cloudinaryError) {
          console.error('❌ Cloudinary upload error:', cloudinaryError);
          return res.status(500).json({ message: 'Failed to upload to Cloudinary', error: cloudinaryError.message });
        }
      }
      
      // Delete old photo from Cloudinary if exists
      if (user.profilePhoto && user.profilePhoto.includes('cloudinary')) {
        try {
          const publicId = user.profilePhoto.split('/').slice(-2).join('/').split('.')[0];
          await cloudinary.uploader.destroy(publicId);
          console.log('🗑️ Old photo deleted from Cloudinary');
        } catch (deleteError) {
          console.error('⚠️ Failed to delete old photo:', deleteError.message);
        }
      }
    } else {
      // ── LOCAL FILESYSTEM FALLBACK ──
      console.log('📸 Cloudinary not configured — using local filesystem fallback');
      const fs = require('fs');
      const path = require('path');
      const uploadDir = path.join(__dirname, '..', 'uploads', 'profile_photos');
      
      // Ensure the directory exists
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      
      // Delete old local photo if exists
      if (user.profilePhoto && !user.profilePhoto.startsWith('http')) {
        const oldPath = path.join(__dirname, '..', user.profilePhoto);
        if (fs.existsSync(oldPath)) {
          try { fs.unlinkSync(oldPath); console.log('🗑️ Old local photo deleted'); } catch (e) { /* ignore */ }
        }
      }
      
      if (req.body.profilePhoto && req.body.profilePhoto.startsWith('data:image')) {
        // Decode base64 and save to disk
        const matches = req.body.profilePhoto.match(/^data:image\/(\w+);base64,(.+)$/);
        if (!matches) {
          return res.status(400).json({ message: 'Invalid image data' });
        }
        const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
        const buffer = Buffer.from(matches[2], 'base64');
        const filename = `profile_${userId}_${Date.now()}.${ext}`;
        const filepath = path.join(uploadDir, filename);
        fs.writeFileSync(filepath, buffer);
        photoUrl = `/uploads/profile_photos/${filename}`;
        console.log('✅ Local upload successful:', photoUrl);
      } else if (req.file) {
        // Copy / move the multipart file
        const fs2 = require('fs');
        const ext = path.extname(req.file.originalname) || '.jpg';
        const filename = `profile_${userId}_${Date.now()}${ext}`;
        const filepath = path.join(uploadDir, filename);
        fs2.copyFileSync(req.file.path, filepath);
        photoUrl = `/uploads/profile_photos/${filename}`;
        console.log('✅ Local upload successful:', photoUrl);
      }
    }
    
    // Update user profile photo
    user.profilePhoto = photoUrl;
    
    // Update profile completion for customers
    if (user.role === 'customer') {
      updateCustomerSectionCompletion(user);
      user.profileProgress = calculateCustomerProfileCompletion(user);
    }
    
    await user.save();
    
    console.log('✅ Profile photo updated in database');
    
    res.json({
      success: true,
      message: 'Profile photo uploaded successfully',
      profilePhoto: photoUrl,
      profileProgress: user.profileProgress,
      profileSections: user.profileSections,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePhoto: user.profilePhoto,
        profileProgress: user.profileProgress
      }
    });
  } catch (err) {
    console.error('❌ Upload profile photo error:', err);
    res.status(500).json({ 
      message: 'Failed to upload photo', 
      error: err.message 
    });
  }
};

// Export helper functions
module.exports.updateCustomerSectionCompletion = updateCustomerSectionCompletion;
module.exports.calculateCustomerProfileProgress = calculateCustomerProfileProgress;
module.exports.calculateCustomerProfileDashboardProgress = calculateCustomerProfileDashboardProgress;
