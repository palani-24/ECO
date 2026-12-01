import express from 'express';
import { 
  registerUser, 
  loginUser, 
  googleAuth,
  googleAuthStatus,
  forgotPassword, 
  resetPassword, 
  getUserProfile,
  updateUserProfile,
  uploadAvatarImage,
  getPublicLeaderboard,
  deleteAccount
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { uploadAvatar } from '../middleware/upload.js';

const router = express.Router();

router.post('/signup', registerUser);
router.post('/login', loginUser);
router.get('/google/status', googleAuthStatus);
router.post('/google', googleAuth);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/leaderboard', getPublicLeaderboard);
router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);
router.post('/upload-avatar', protect, uploadAvatar.single('avatar'), uploadAvatarImage);
router.delete('/account', protect, deleteAccount);

export default router;


