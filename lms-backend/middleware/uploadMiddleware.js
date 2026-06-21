// middleware/uploadMiddleware.js
// Handles file uploads using Multer

const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');

// Allowed file types
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'video/mp4',
  'application/zip',
  'application/x-zip-compressed',
];

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Store in uploads/{courseId}/ folder
    const courseId = req.params.courseId || req.body.course_id || 'general';
    const dir = path.join(__dirname, '..', 'uploads', String(courseId));
    // Create directory if it doesn't exist
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // unique filename: timestamp-randomNumber.extension
    const ext      = path.extname(file.originalname).toLowerCase();
    const unique   = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  }
});

// File filter — reject disallowed types
const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type not allowed: ${file.mimetype}`), false);
  }
};

// Upload middleware instances
const uploadMaterial = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 52428800 } // 50 MB
}).single('file');

const uploadThumbnail = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, '..', 'uploads', 'thumbnails');
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `thumb-${Date.now()}${ext}`);
    }
  }),
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/jpg', 'image/png'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG/PNG images allowed for thumbnails.'), false);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5 MB
}).single('thumbnail');

const uploadProfile = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, '..', 'uploads', 'profiles');
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `profile-${req.user.user_id}-${Date.now()}${ext}`);
    }
  }),
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/jpg', 'image/png'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG/PNG images allowed for profile pictures.'), false);
    }
  },
  limits: { fileSize: 2 * 1024 * 1024 } // 2 MB
}).single('profile_picture');

// Error handler wrapper for multer
const handleUpload = (uploadFn) => (req, res, next) => {
  uploadFn(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'File too large. Maximum size is 50 MB.' });
      }
      return res.status(400).json({ success: false, message: err.message });
    } else if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
};

module.exports = {
  uploadMaterial: handleUpload(uploadMaterial),
  uploadThumbnail: handleUpload(uploadThumbnail),
  uploadProfile: handleUpload(uploadProfile),
};
