const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary.config');

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'laptop-repair-booking/technicians',
    allowed_formats: ['pdf', 'jpg', 'jpeg', 'png']
  }
});

const documentFilter = (req, file, cb) => {
  const allowedTypes = /pdf|jpeg|jpg|png/;
  const mimetype = allowedTypes.test(file.mimetype);
  if (mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, JPG, PNG files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 5
  },
  fileFilter: documentFilter
}).array('documents', 5);

module.exports = upload;
