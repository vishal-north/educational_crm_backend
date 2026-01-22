const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { authLimiter } = require('../middleware/rateLimiting');
const { 
  registerSchema, 
  enhancedStudentRegisterSchema,
  loginSchema, 
  refreshTokenSchema, 
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyOTPSchema
} = require('../validators/authValidators');

const router = express.Router();

// Public routes with strict rate limiting
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/register/student', authLimiter, validate(enhancedStudentRegisterSchema), authController.registerStudent);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authLimiter, validate(refreshTokenSchema), authController.refresh);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/verify-otp', authLimiter, validate(verifyOTPSchema), authController.verifyOTP);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword);

// Protected routes
router.post('/logout', authenticate, validate(logoutSchema), authController.logout);
router.get('/me', authenticate, authController.getMe);

module.exports = router;