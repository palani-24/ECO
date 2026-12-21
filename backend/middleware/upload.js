import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';

const getUploadDir = () => (
  process.env.VERCEL
    ? path.join(os.tmpdir(), 'ecoreward-uploads', 'profiles')
    : path.join('uploads', 'profiles')
);

const ensureUploadDir = (dir) => {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return true;
  } catch (err) {
    console.warn('[Upload Middleware] Upload directory unavailable:', err.message);
    return false;
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = getUploadDir();
    if (ensureUploadDir(uploadDir)) {
      cb(null, uploadDir);
    } else {
      cb(new Error('File upload storage unavailable in this environment'));
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `avatar-${req.user ? req.user._id : 'user'}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

export const uploadAvatar = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter
});
