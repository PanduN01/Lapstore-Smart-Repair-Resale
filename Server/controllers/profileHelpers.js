// ============================================
// SIMPLIFIED PROFILE COMPLETION CALCULATION
// Single source of truth for customer profile completion
// ============================================

/**
 * Calculate customer profile completion percentage
 * Total = 100%
 * - Basic Information (name, dateOfBirth, gender) → 20%
 * - Contact Information (phone, email) → 15%
 * - Address Information (street, city, state, pincode) → 25%
 * - Preferences (communicationPreference) → 15%
 * - Profile Photo → 10%
 * - Account Security (password) → 15%
 */
const calculateCustomerProfileCompletion = (user) => {
  let progress = 0;
  
  // Basic Information → 20%
  if (user.name && user.dateOfBirth && user.gender) {
    progress += 20;
  }
  
  // Contact Information → 15%
  if (user.phone && user.email) {
    progress += 15;
  }
  
  // Address Information → 25%
  if (user.address?.street && user.address?.city && user.address?.state && user.address?.pincode) {
    progress += 25;
  }
  
  // Preferences → 15%
  if (user.communicationPreference) {
    progress += 15;
  }
  
  // Profile Photo → 10%
  if (user.profilePhoto) {
    progress += 10;
  }
  
  // Account Security → 15% (password always exists for registered users)
  if (user.password) {
    progress += 15;
  }
  
  return progress;
};

/**
 * Get user profile with fresh calculation
 * GET /api/users/profile
 */
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Calculate fresh profile completion
    let profileCompletion = 0;
    
    if (user.role === 'customer') {
      profileCompletion = calculateCustomerProfileCompletion(user);
      user.profileProgress = profileCompletion;
    } else if (user.role === 'technician') {
      // Use existing technician calculation
      profileCompletion = calculateProfileCompletion(user.profileSections);
      user.profileCompletion = profileCompletion;
    }
    
    // Save updated progress to database
    await user.save();
    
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
      profileProgress: user.profileProgress,
      profileCompletion: user.profileCompletion
    };
    
    res.json({
      user: userResponse,
      profileCompletion
    });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

/**
 * Update user profile
 * PUT /api/users/profile
 */
exports.updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const updates = req.body;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Update allowed fields
    const allowedFields = [
      'name', 'dateOfBirth', 'gender', 'phone', 'mobile',
      'address', 'communicationPreference', 'preferredServiceType'
    ];
    
    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        if (field === 'address' && typeof updates[field] === 'object') {
          // Merge address object
          user.address = { ...user.address, ...updates[field] };
        } else {
          user[field] = updates[field];
        }
      }
    });
    
    // Recalculate profile completion
    let profileCompletion = 0;
    
    if (user.role === 'customer') {
      profileCompletion = calculateCustomerProfileCompletion(user);
      user.profileProgress = profileCompletion;
    } else if (user.role === 'technician') {
      profileCompletion = calculateProfileCompletion(user.profileSections);
      user.profileCompletion = profileCompletion;
    }
    
    await user.save();
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      profileCompletion,
      user: {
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
        mobileVerified: user.mobileVerified
      }
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

module.exports = {
  calculateCustomerProfileCompletion,
  getUserProfile,
  updateUserProfile
};
