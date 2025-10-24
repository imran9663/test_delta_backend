// src/routes/auth/authRoutes.js
const express = require('express');
const authController = require('../../controllers/auth/authController');
const authMiddleware = require('../../middleware/auth');
const { commonValidators } = require('../../middleware/validation');
const rateLimiter = require('../../middleware/rateLimiter');

// Import validators
const {
  registerValidator,
  loginValidator,
  tokenValidator
} = require('../../validators/auth/loginValidator');

const router = express.Router();


// Public routes (no authentication required)

/**
 * @route   POST /api/auth/register
 * @desc    Register new user
 * @access  Public
 * @body    { username, email, password, firstName, lastName, phoneNumber? }
 */
router.post('/register',
  rateLimiter.authLimiter, // Rate limiting for account creation
  registerValidator, // Input validation
  commonValidators.register, // Handle validation errors
  authController.register
);

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and get tokens
 * @access  Public
 * @body    { identifier, password, rememberMe?, deviceName? }
 */
router.post('/login',
  rateLimiter.authLimiter, // Rate limiting for login attempts
  loginValidator, // Input validation
  commonValidators.login,
  authController.login
);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token using refresh token
 * @access  Public (requires refresh token)
 * @body    { refreshToken? } or uses HTTP-only cookie
 */
router.post('/refresh',
  // rateLimiter.refreshTokenLimiter, // Rate limiting for token refresh
  authController.refreshTokens
);

/**
 * @route   GET /api/auth/verify-email/:token
 * @desc    Verify email address using token
 * @access  Public
 * @params  { token }
 */
router.get('/verify-email/:token',
  rateLimiter.authLimiter, // Rate limiting for email verification
  tokenValidator, // Token validation
  authController.verifyEmail
);

/**
 * @route   POST /api/auth/resend-verification
 * @desc    Resend email verification link
 * @access  Public
 * @body    { email }
 */
// router.post('/resend-verification',
//   rateLimiter.generalLimiter, // Rate limiting
//   emailValidator, // Email validation
//   authController.resendEmailVerification
// );

/**
 * @route   GET /api/auth/status
 * @desc    Check authentication status
 * @access  Public (optional auth)
 */
router.get('/status',
  authController.checkAuth
);


// Protected routes (authentication required)

/**
 * @route   POST /api/auth/logout
 * @desc    Logout current session
 * @access  Private
 */
router.post('/logout',
  authMiddleware.authenticateToken, // Require authentication
  authController.logout
);

/**
 * @route   POST /api/auth/logout-all
 * @desc    Logout from all devices/sessions
 * @access  Private
 */
router.post('/logout-all',
  authMiddleware.authenticateToken, // Require authentication
  authController.logout
);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me',
  authMiddleware.authenticateToken, // Require authentication
  authController.getProfile
);

/**
 * @route   GET /api/auth/sessions
 * @desc    Get user's active sessions
 * @access  Private
 */
router.get('/sessions',
  authMiddleware.authenticateToken, // Require authentication
  authController.getSessions
);

/**
 * @route   DELETE /api/auth/sessions/:sessionId
 * @desc    Terminate specific session
 * @access  Private
 * @params  { sessionId }
 */
// router.delete('/sessions/:sessionId',
//   authMiddleware.authenticateToken, // Require authentication
//   authController.terminateSession
// );

/**
 * @route   GET /api/auth/stats
 * @desc    Get authentication statistics
 * @access  Private
 * @query   { days? }
 */
// router.get('/stats',
//   authMiddleware.authenticateToken, // Require authentication
//   // authMiddleware.requirePermission('auth:read'), // Require specific permission (to be implemented)
//   authController.getAuthStats
// );

// Route parameter validation middleware
router.param('token', (req, res, next, token) => {
  // Validate token format
  if (!token || token.length < 10) {
    return res.status(400).json({
      success: false,
      message: 'Invalid token format',
      error: 'TOKEN_INVALID_FORMAT'
    });
  }
  next();
});

router.param('sessionId', (req, res, next, sessionId) => {
  // Validate UUID format for session ID
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!sessionId || !uuidRegex.test(sessionId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid session ID format',
      error: 'SESSION_ID_INVALID_FORMAT'
    });
  }
  next();
});

module.exports = router;
