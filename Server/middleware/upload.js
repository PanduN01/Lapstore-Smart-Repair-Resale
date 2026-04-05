const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Sanitize filename to prevent path traversal
const sanitizeFilename = (filename) => {
  // Remove any path separators and parent directory references
  return filename.replace(/[/\\]/g, '').replace(/\.\./g, '').replace(/[^a-zA-Z0-9._-]/g, '_');
};

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Local storage configuration
const localStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Ensure destination is always the uploads directory
    cb(null, uploadsDir);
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
  // Allow images and videos
  const allowedImageTypes = /jpeg|jpg|png|gif|webp/;
  const allowedVideoTypes = /mp4|avi|mov|wmv|flv|mkv|webm/;
  
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  const isImage = allowedImageTypes.test(ext) || file.mimetype.startsWith('image/');
  const isVideo = allowedVideoTypes.test(ext) || file.mimetype.startsWith('video/');
  
  if (isImage || isVideo) {
    cb(null, true);
  } else {
    cb(new Error('Only image and video files are allowed!'), false);
  }
};

const upload = multer({ 
  storage: localStorage,
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1,
    fieldSize: 2 * 1024 * 1024 // 2MB field size limit
  },
  fileFilter: fileFilter
});

const uploadMultiple = multer({
  storage: localStorage,
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB per file
    files: 6, // 5 images + 1 video
    fieldSize: 2 * 1024 * 1024 // 2MB field size limit
  },
  fileFilter: fileFilter
}).array('images', 5);

module.exports = { upload, uploadMultiple };
