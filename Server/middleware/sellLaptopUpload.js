const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Sanitize filename to prevent path traversal
const sanitizeFilename = (filename) => {
  if (!filename || typeof filename !== 'string') {
    return 'unnamed_file';
  }
  // Remove any path separators and parent directory references
  // Remove null bytes, control characters, and dangerous patterns
  return filename
    .replace(/[/\\]/g, '') // Remove path separators
    .replace(/\.\./g, '') // Remove parent directory references
    .replace(/\0/g, '') // Remove null bytes
    .replace(/[<>:"|?*]/g, '') // Remove Windows reserved characters
    .replace(/^\./g, '') // Remove leading dots
    .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace other special chars with underscore
    .substring(0, 255); // Limit filename length
};

// Define safe upload directory as constant
const SAFE_UPLOAD_DIR = path.join(path.dirname(__dirname), 'uploads', 'sell-laptops');

// Validate and create uploads directory safely
const createUploadDirectory = () => {
  try {
    // Verify the path doesn't contain traversal sequences
    if (SAFE_UPLOAD_DIR.includes('..')) {
      throw new Error('Invalid directory path detected');
    }
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(SAFE_UPLOAD_DIR)) {
      fs.mkdirSync(SAFE_UPLOAD_DIR, { recursive: true, mode: 0o755 });
      console.log('✅ Created upload directory:', SAFE_UPLOAD_DIR);
    }
    
    return SAFE_UPLOAD_DIR;
  } catch (error) {
    console.error('❌ Error creating upload directory:', error);
    throw new Error('Failed to initialize upload directory');
  }
};

// Initialize upload directory with validation
const sellLaptopsDir = createUploadDirectory();

// Storage configuration for sell laptop uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Use pre-validated constant path only
    cb(null, SAFE_UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    // Sanitize original filename
    const sanitizedName = sanitizeFilename(file.originalname);
    const ext = path.extname(sanitizedName);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedImageTypes = /jpeg|jpg|png|gif|webp/;
  const allowedVideoTypes = /mp4|avi|mov|wmv|webm/;
  
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  
  if (file.fieldname === 'images') {
    const isValidImage = allowedImageTypes.test(ext) || file.mimetype.startsWith('image/');
    if (isValidImage) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for images field!'), false);
    }
  } else if (file.fieldname === 'video') {
    const isValidVideo = allowedVideoTypes.test(ext) || file.mimetype.startsWith('video/');
    if (isValidVideo) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed for video field!'), false);
    }
  } else {
    cb(new Error('Unexpected field'), false);
  }
};

const sellLaptopUpload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
    files: 6, // Max 5 images + 1 video
    fieldSize: 2 * 1024 * 1024 // 2MB field size limit
  },
  fileFilter: fileFilter
}).fields([
  { name: 'images', maxCount: 5 },
  { name: 'video', maxCount: 1 }
]);

module.exports = { sellLaptopUpload };
