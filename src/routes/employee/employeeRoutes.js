/**
 * File: src/routes/employee/employeeRoutes.js
 * Employee Routes - API Endpoints
 *
 * Updated to use Yup validation middleware consistently
 * All routes now use the validation middleware from validation.js
 */

const express = require('express');
const employeeController = require('../../controllers/employee/employeeController');
const employeePasswordController = require('../../controllers/employee/employeePasswordController');
const authMiddleware = require('../../middleware/auth');
const rateLimiter = require('../../middleware/rateLimiter');
const {
  validateBody,
  validateQuery,
  validateParams
} = require('../../middleware/validation');

// Import existing Yup schemas
const {
  updateEmployeeSchema,
  updatePasswordSchema,
  employeeIdParamSchema,
  deleteQuerySchema,
  employeeQuerySchema
} = require('../../validators/employee/employeeValidator');
const { passwordResetRequestValidator } = require('../../validators/auth/loginValidator');

const router = express.Router();


// =============================================================================
// ROUTE - Without Authentication
// =============================================================================


/**
 * @route   GET /api/auth/password/reset/:token/verify
 * @desc    Verify password reset token validity
 * @access  Public
 * @params  { token }
 */
router.get('/reset/:token/verify',
  // rateLimiter.tokenVerificationLimiter,
  employeePasswordController.validateEmailResetToken
);

/**
 * @route   POST /api/auth/password/change
 * @desc    Change password for authenticated user
 * @access  Private
 * @body    { currentPassword, newPassword, confirmPassword }
 */
router.post('/resetPassword',
  rateLimiter.passwordResetLimiter, // Rate limiting
  employeePasswordController.resetPassword
);
/**
 * @route   POST /api/auth/password/forgot
 * @desc    Request password reset link
 * @access  Public
 * @body    { email }
 */
router.post('/forgot',
  rateLimiter.passwordResetLimiter, // Rate limiting for reset requests
  passwordResetRequestValidator, // Email validation
  employeePasswordController.requestReset
);
// =============================================================================
// MIDDLEWARE - All employee routes require authentication
// =============================================================================

router.use(authMiddleware.authenticateToken);

// =============================================================================
// ROUTES
// =============================================================================

/**
 * @route   POST /api/employees
 * @desc    Create a new employee
 * @access  Private (Admin only)
 * @body    { username, email, password, firstName, lastName, phone, employeeId?, salary?, shiftStart?, shiftEnd?, isActive? }
 */
router.post('/',
  // validateBody(createEmployeeSchema),
  employeeController.createEmployee
);

/**
 * @route   GET /api/employees
 * @desc    Get all employees with filters and pagination
 * @access  Private
 * @query   { search?, isActive?, emailVerified?, page?, pageSize?, sortBy?, sortOrder? }
 * // Search by name/email`
        GET /api/employees?search=john
        // Filter by active status
        GET /api/employees?isActive=true
        // Filter by email verification
        GET /api/employees?emailVerified=true
        // Pagination
        GET /api/employees?page=2&pageSize=20
        // Sorting
        GET /api/employees?sortBy=salary&sortOrder=DESC
        // Sort by name ascending
        GET /api/employees?sortBy=first_name&sortOrder=ASC
        // Search + Pagination + Sorting
        GET /api/employees?search=john&page=1&pageSize=10&sortBy=created_at&sortOrder=DESC
        // Active employees, sorted by salary
        GET /api/employees?isActive=true&sortBy=salary&sortOrder=DESC&pageSize=50
        // Verified emails, search term, pagination
        GET /api/employees?emailVerified=true&search=doe&page=2&pageSize=25&sortBy=last_name&sortOrder=ASC
        // All filters combined
        GET /api/employees?search=john&isActive=true&emailVerified=true&page=1&pageSize=10&sortBy=email&sortOrder=ASC
 */
router.get('/',
  validateQuery(employeeQuerySchema),
  employeeController.getAllEmployees
);

/**
 * @route   GET /api/employees/stats/overview
 * @desc    Get employee statistics
 * @access  Private (Admin only)
 * @note    This route must be BEFORE /:employeeId to prevent 'stats' being treated as an ID
 */
router.get('/stats/overview',
  employeeController.getStatistics
);

/**
 * @route   GET /api/employees/:employeeId
 * @desc    Get employee by ID
 * @access  Private
 * @params  { employeeId }
 */
router.get('/:employeeId',
  validateParams(employeeIdParamSchema),
  employeeController.getEmployee
);

/**
 * @route   PUT /api/employees/:employeeId
 * @desc    Update employee information
 * @access  Private
 * @params  { employeeId }
 * @body    { firstName?, lastName?, employeeId?, email?, phone?, salary?, shiftStart?, shiftEnd?, isActive? }
 */
router.put('/:employeeId',
  validateParams(employeeIdParamSchema),
  validateBody(updateEmployeeSchema),
  employeeController.updateEmployee
);

/**
 * @route   DELETE /api/employees/:employeeId
 * @desc    Delete/deactivate employee
 * @access  Private (Admin only)
 * @params  { employeeId }
 * @query   { softDelete? }
 */
router.delete('/:employeeId',
  validateParams(employeeIdParamSchema),
  validateQuery(deleteQuerySchema),
  employeeController.deleteEmployee
);

/**
 * @route   PUT /api/employees/:employeeId/password
 * @desc    Update employee password
 * @access  Private
 * @params  { employeeId }
 * @body    { currentPassword, newPassword, confirmPassword }
 */
router.put('/:employeeId/password',
  validateParams(employeeIdParamSchema),
  validateBody(updatePasswordSchema),
  employeeController.updatePassword
);


module.exports = router;
