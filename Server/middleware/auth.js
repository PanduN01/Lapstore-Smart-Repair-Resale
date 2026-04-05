const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }
    
    const token = authHeader.replace('Bearer ', '').trim();
    console.log('🔑 Auth middleware - Token present:', !!token);
    
    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    // Verify token
    if (!process.env.JWT_ACCESS_SECRET) {
      console.error('❌ JWT_ACCESS_SECRET not configured');
      return res.status(500).json({ message: 'Server configuration error' });
    }

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    console.log('🔓 Auth middleware - Decoded user:', decoded.userId);
    
    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      isAdmin: decoded.isAdmin || false,
      role: decoded.role || 'customer'
    };
    
    next();
  } catch (err) {
    console.error('❌ Auth middleware error:', err.message);
    
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        message: 'Token expired', 
        expired: true,
        code: 'TOKEN_EXPIRED'
      });
    }
    
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        message: 'Invalid token',
        code: 'INVALID_TOKEN'
      });
    }
    
    res.status(401).json({ message: 'Token is not valid' });
  }
};

const isAdmin = async (req, res, next) => {
  try {
    // Check if user info exists
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    const user = await User.findById(req.user.userId).select('isAdmin role').lean();
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (!user.isAdmin && user.role !== 'admin') {
      return res.status(403).json({ 
        message: 'Access denied. Admin privileges required.',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    next();
  } catch (err) {
    console.error('❌ isAdmin middleware error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

const isApprovedTechnician = async (req, res, next) => {
  try {
    // Check if user info exists
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    const user = await User.findById(req.user.userId)
      .select('role isApproved requestStatus')
      .lean();
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (user.role !== 'technician') {
      return res.status(403).json({ 
        message: 'Access denied. Technician privileges required.',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    if (!user.isApproved || user.requestStatus !== 'approved') {
      return res.status(403).json({ 
        message: 'Access denied. Your account is not yet approved.',
        requestStatus: user.requestStatus,
        isApproved: user.isApproved,
        code: 'ACCOUNT_NOT_APPROVED'
      });
    }
    
    next();
  } catch (err) {
    console.error('❌ isApprovedTechnician middleware error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { auth, isAdmin, isApprovedTechnician };
