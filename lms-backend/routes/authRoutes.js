// routes/authRoutes.js

const express    = require('express');
const router     = express.Router();
const rateLimit  = require('express-rate-limit');
const { verifyToken } = require('../middleware/authMiddleware');
const authController  = require('../controllers/authController');

// Strict rate limiter for auth endpoints (10 requests/min per IP)
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many auth attempts. Try again in 1 minute.' }
});

// POST /api/v1/auth/register
router.post('/register', authLimiter, authController.register);

// POST /api/v1/auth/login
router.post('/login', authLimiter, authController.login);

// POST /api/v1/auth/logout   (requires token)
router.post('/logout', verifyToken, authController.logout);

// POST /api/v1/auth/forgot-password
router.post('/forgot-password', authLimiter, authController.forgotPassword);

// POST /api/v1/auth/reset-password
router.post('/reset-password', authLimiter, authController.resetPassword);

// GET  /api/v1/auth/verify-email/:token
router.get('/verify-email/:token', authController.verifyEmail);

// GET  /api/v1/auth/me   (get current user info)
router.get('/me', verifyToken, authController.getMe);

module.exports = router;
