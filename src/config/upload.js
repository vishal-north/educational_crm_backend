const multer = require('multer');
const path = require('path');
const fs = require('fs');

const ensureUploadDir = () => {
  const uploadDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  
  const subdirs = ['documents', 'resources'];
  subdirs.forEach(subdir => {
    const subdirPath = path.join(uploadDir, subdir);
    if (!fs.existsSync(subdirPath)) {
      fs.mkdirSync(subdirPath, { recursive: true });
    }
  });
};

const generateUniqueFilename = (originalName) => {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 15);
  const extension = path.extname(originalName).toLowerCase();
  const baseName = path.basename(originalName, extension).replace(/[^a-zA-Z0-9]/g, '_');
  
  return `${timestamp}_${randomString}_${baseName}${extension}`;
};

const isFileTypeAllowed = (filename) => {
  const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'pdf,doc,docx,jpg,jpeg,png').split(',');
  const extension = path.extname(filename).toLowerCase().substring(1);
  return allowedTypes.includes(extension);
};

const createStorage = (subdir = 'documents') => {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = path.join(process.cwd(), 'uploads', subdir);
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueFilename = generateUniqueFilename(file.originalname);
      cb(null, uniqueFilename);
    }
  });
};

const fileFilter = (req, file, cb) => {
  if (!isFileTypeAllowed(file.originalname)) {
    const error = new Error('File type not allowed');
    error.code = 'INVALID_FILE_TYPE';
    return cb(error, false);
  }
  cb(null, true);
};

const createUploadMiddleware = (subdir = 'documents') => {
  ensureUploadDir();
  
  return multer({
    storage: createStorage(subdir),
    fileFilter: fileFilter,
    limits: {
      fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760
    }
  }).single('file');
};

module.exports = {
  createUploadMiddleware,
  generateUniqueFilename,
  isFileTypeAllowed
};