const { body, param, query, validationResult } = require('express-validator');

// Validation error handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      message: 'Validation failed', 
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

// Auth validation
exports.validateRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/).withMessage('Name can only contain letters and spaces'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain uppercase, lowercase, and number'),
  handleValidationErrors
];

exports.validateLogin = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
  handleValidationErrors
];

exports.validateTechnicianRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Invalid Indian mobile number'),
  body('qualification')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Qualification too long'),
  handleValidationErrors
];

// Profile validation
exports.validateProfileUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('dateOfBirth')
    .optional()
    .isISO8601().withMessage('Invalid date format')
    .custom((value) => {
      const age = (new Date() - new Date(value)) / (1000 * 60 * 60 * 24 * 365);
      if (age < 18) throw new Error('Must be at least 18 years old');
      if (age > 100) throw new Error('Invalid age');
      return true;
    }),
  body('gender')
    .optional()
    .isIn(['male', 'female', 'other', 'prefer-not-to-say']).withMessage('Invalid gender'),
  body('phone')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/).withMessage('Invalid Indian mobile number'),
  body('address.pincode')
    .optional()
    .matches(/^\d{6}$/).withMessage('Invalid pincode'),
  handleValidationErrors
];

// OTP validation
exports.validateOTP = [
  body('otp')
    .notEmpty().withMessage('OTP is required')
    .isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
    .isNumeric().withMessage('OTP must be numeric'),
  handleValidationErrors
];

exports.validateMobileOTP = [
  body('mobile')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/).withMessage('Invalid Indian mobile number'),
  handleValidationErrors
];

// Password validation
exports.validateChangePassword = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain uppercase, lowercase, and number')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) {
        throw new Error('New password must be different from current password');
      }
      return true;
    }),
  handleValidationErrors
];

exports.validateForgotPassword = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  handleValidationErrors
];

exports.validateResetPassword = [
  param('token')
    .notEmpty().withMessage('Token is required')
    .isLength({ min: 64, max: 64 }).withMessage('Invalid token'),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain uppercase, lowercase, and number'),
  handleValidationErrors
];

// Repair request validation
exports.validateRepairRequest = [
  body('fullName')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('laptopModel')
    .trim()
    .notEmpty().withMessage('Laptop model is required')
    .isLength({ min: 2, max: 100 }).withMessage('Laptop model must be between 2 and 100 characters'),
  body('serviceType')
    .notEmpty().withMessage('Service type is required')
    .isIn([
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
    ]).withMessage('Invalid service type'),
  body('issueDescription')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  body('preferredDate')
    .notEmpty().withMessage('Preferred date is required')
    .isISO8601().withMessage('Invalid date format')
    .custom((value) => {
      const date = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (date < today) throw new Error('Date cannot be in the past');
      return true;
    }),
  handleValidationErrors
];

// Repair workflow validation
exports.validateProposePrice = [
  body('estimatedPrice')
    .notEmpty().withMessage('Price is required')
    .isFloat({ min: 100, max: 100000 }).withMessage('Price must be between ₹100 and ₹100,000')
    .toFloat(),
  body('technicianMessage')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Message too long'),
  handleValidationErrors
];

exports.validateRepairId = [
  body('repairId')
    .notEmpty().withMessage('Repair ID is required')
    .isMongoId().withMessage('Invalid repair ID'),
  handleValidationErrors
];

exports.validateRequestId = [
  param('requestId')
    .notEmpty().withMessage('Request ID is required')
    .isMongoId().withMessage('Invalid request ID'),
  handleValidationErrors
];

// Payment validation
exports.validatePayment = [
  body('repairId')
    .notEmpty().withMessage('Repair ID is required')
    .isMongoId().withMessage('Invalid repair ID'),
  body('paymentMethod')
    .notEmpty().withMessage('Payment method is required')
    .isIn(['UPI', 'Card', 'NetBanking', 'COD', 'Razorpay']).withMessage('Invalid payment method'),
  body('paymentId')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Payment ID too long'),
  handleValidationErrors
];

exports.validateCreateOrder = [
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: 1, max: 10000000 }).withMessage('Amount must be between ₹1 and ₹10,000,000')
    .toFloat(),
  handleValidationErrors
];

// Technician validation
exports.validateTechnicianPersonal = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('dateOfBirth')
    .optional()
    .isISO8601().withMessage('Invalid date format'),
  body('gender')
    .optional()
    .isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  body('mobile')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/).withMessage('Invalid Indian mobile number'),
  handleValidationErrors
];

exports.validateTechnicianProfessional = [
  body('yearsOfExperience')
    .optional()
    .isInt({ min: 0, max: 50 }).withMessage('Experience must be between 0 and 50 years')
    .toInt(),
  body('specialization')
    .optional()
    .custom((value) => {
      if (Array.isArray(value) && value.length > 10) {
        throw new Error('Maximum 10 specializations allowed');
      }
      return true;
    }),
  handleValidationErrors
];

exports.validateTechnicianBank = [
  body('bankAccount')
    .optional()
    .trim()
    .matches(/^\d{9,18}$/).withMessage('Invalid bank account number'),
  body('ifscCode')
    .optional()
    .trim()
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/).withMessage('Invalid IFSC code'),
  body('upiId')
    .optional()
    .trim()
    .matches(/^[\w.-]+@[\w.-]+$/).withMessage('Invalid UPI ID'),
  body('panCard')
    .optional()
    .trim()
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/).withMessage('Invalid PAN card number'),
  handleValidationErrors
];

// Admin validation
exports.validateTechnicianId = [
  param('technicianId')
    .notEmpty().withMessage('Technician ID is required')
    .isMongoId().withMessage('Invalid technician ID'),
  handleValidationErrors
];

// MongoDB ID validation
exports.validateMongoId = (paramName = 'id') => [
  param(paramName)
    .notEmpty().withMessage(`${paramName} is required`)
    .isMongoId().withMessage(`Invalid ${paramName}`),
  handleValidationErrors
];

// Email validation
exports.validateEmail = [
  param('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  handleValidationErrors
];

module.exports.handleValidationErrors = handleValidationErrors;
