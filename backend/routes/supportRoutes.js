import express from 'express';
import { 
  sendSupportMessage, 
  getUserSupportMessages, 
  getAdminSupportMessages, 
  replySupportMessage,
  handleAIChat
} from '../controllers/supportController.js';
import { protect, authorize } from '../middleware/auth.js';
import { aiChatLimiter } from '../middleware/security.js';

const router = express.Router();

// Real AI Assistant Conversation Route (public, rate limited, identity from session only)
router.post('/ai-chat', aiChatLimiter, handleAIChat);

// User / Driver Routes
router.post('/send', protect, sendSupportMessage);
router.get('/my-messages', protect, getUserSupportMessages);

// Admin Routes
router.get('/admin/all', protect, authorize('admin'), getAdminSupportMessages);
router.put('/admin/reply/:id', protect, authorize('admin'), replySupportMessage);

export default router;
