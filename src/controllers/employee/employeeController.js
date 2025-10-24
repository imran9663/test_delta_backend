/**
 * File: src/controllers/employee/employeeController.js
 * Employee Controller - HTTP Request Handlers
 *
 * Handles all HTTP requests for employee management operations.
 * Validates requests using Yup schemas, delegates to services, and returns formatted responses.
 *
 * For beginners:
 * - Controllers handle HTTP requests and responses
 * - They validate input using schemas, call services, and format responses
 * - Uses functional programming approach with individual handler functions
 * - Each function handles one specific endpoint
 */

const employeeService = require('../../services/employee/employeeService');
const employeeRoleService = require('../../services/rbac/employeeRoleService');

const {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeePasswordSchema,
  employeeLoginSchema,
  employeeSearchSchema,
  bulkCreateEmployeesSchema,
  bulkUpdateEmployeeStatusSchema,
  verifyEmployeeEmailSchema,
  resendVerificationEmailSchema,
  employeeProfileUpdateSchema,
  employeeValidationHelpers
} = require('../../schemas/employee/employeeSchema');
const { success, created, badRequest, notFound, unauthorized, internalServerError } = require('../../utils/apiResponse');
const { logError, logAuth, logSecurity } = require('../../utils/logger');
const { ERROR_CODES, createError } = require('../../utils/errorCodes');
const { requestInitialPasswordReset } = require('../../services/auth/passwordService');
const { sendEmployeeWelcomeEmail } = require('../../services/email/employeeEmailService');

/**
 * Create a new employee
 * POST /api/employees
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const createEmployee = async (req, res) => {
  try {
    const { body } = req;
    const createdBy = req.user?.userId;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');
    // Validate employee data using Yup schema
    const validatedData = await createEmployeeSchema.validate(body, {
      stripUnknown: true,
      abortEarly: false
    });

    // Call employee service
    const result = await employeeService.createEmployee(validatedData, createdBy);


    const roleBody = {
      'userId': result.data.id,
      'roleId': body.roleId,
      'isPrimary': true,
      'context': 'onboarding',
      'assignmentReason': 'The reason for this assignment is the creation of a new employee profile during the onboarding process within the system.',
      'notifyUser': false
    };
    // call role assignment service

    if (result.success) {
      logAuth('Employee created successfully', createdBy, {
        employeeId: result.data.id,
        email: result.data.email,
        ipAddress
      });
      const roleResult = await employeeRoleService.assignRole(roleBody, createdBy);
      console.log('🚀 ~ createEmployee ~ roleResult:', roleResult);
      if (!roleResult.success) {
        return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
          field: roleResult.field,
          details: roleResult.errors
        }));
      }
      if (result.success) {
        logAuth('Employee created successfully', createdBy, {
          targetUserId: result.data.id,
          roleId: body.roleId
        });
      }
      // generate password reset token creation flow
      const reset_result = await requestInitialPasswordReset(result.data, { ipAddress, userAgent });
      if (reset_result.success) {
        // trigger Email
        const employeeDetails = { ...result.data, tempPassword: validatedData.password };
        const token = reset_result.data.resetToken;
        sendEmployeeWelcomeEmail(employeeDetails, token);
        return created(res, result.data, 'Employee created with role and verification Token Sent to Email');
      }
    }

    logAuth('Employee creation failed ', createdBy, {
      reason: result.message,
      ipAddress
    });

    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field,
      details: result.errors
    }));

  } catch (error) {
    logError('Error in createEmployee controller', error, {
      body: req.body,
      ipAddress: req.ip,
      userId: req.user?.userId
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Validation failed', {
        errors: error.errors,
        field: error.path
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to create employee',
      process.env.NODE_ENV === 'development' ? { error: error.message } : {}
    ));
  }
};

/**
 * Get employee by ID
 * GET /api/employees/:employeeId
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const getEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;

    if (!employeeId) {
      return badRequest(res, 'Employee ID is required');
    }

    const result = await employeeService.getEmployeeById(employeeId);

    if (result.success) {
      return success(res, result.data, result.message);
    }

    logAuth('Employee not found', req.user?.userId, { employeeId });
    return notFound(res, result.message, createError(ERROR_CODES.NOT_FOUND.code, {
      resource: 'Employee',
      id: employeeId
    }));

  } catch (error) {
    logError('Error in getEmployee controller', error, {
      employeeId: req.params.employeeId,
      userId: req.user?.userId
    });

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to retrieve employee'
    ));
  }
};

/**
 * Get all employees with filters and pagination
 * GET /api/employees
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const getAllEmployees = async (req, res) => {
  try {


    // Prepare search parameters
    const searchParams = {
      search: req.query.search || '',
      isActive: req.query.isActive ? req.query.isActive === true : null,
      emailVerified: req.query.emailVerified ? req.query.emailVerified === true : null,
      page: parseInt(req.query.page) || 1,
      pageSize: parseInt(req.query.pageSize) || 10,
      sortBy: req.query.sortBy || 'created_at',
      sortOrder: (req.query.sortOrder || 'DESC').toUpperCase(),
      createdAfter: req.query.createdAfter || null,
      createdBefore: req.query.createdBefore || null
    };

    // Validate search parameters using Yup schema
    const validatedParams = await employeeSearchSchema.validate(searchParams, {
      stripUnknown: true,
      abortEarly: false
    });

    const result = await employeeService.getAllEmployees(validatedParams);

    if (result.success) {
      return success(res, result.data, result.message, 200, {
        pagination: result.pagination
      });
    }

    return badRequest(res, result.message, createError(
      ERROR_CODES.QUERY_ERROR.code,
      'Failed to retrieve employees'
    ));

  } catch (error) {
    logError('Error in getAllEmployees controller', error, {
      query: req.query,
      userId: req.user?.userId
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Invalid search parameters', {
        errors: error.errors
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to retrieve employees'
    ));
  }
};

/**
 * Update employee information
 * PUT /api/employees/:employeeId
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const updateEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { body } = req;
    const updatedBy = req.user?.userId;  // employeePK

    if (!employeeId) {
      return badRequest(res, 'Employee ID is required');
    }

    // Validate update data using Yup schema
    const validatedData = await updateEmployeeSchema.validate(body, {
      stripUnknown: true,
      abortEarly: false
    });

    const result = await employeeService.updateEmployee(employeeId, validatedData, updatedBy);

    if (result.success) {
      logAuth('Employee updated successfully', updatedBy, {
        employeeId,
        updatedFields: Object.keys(validatedData)
      });

      return success(res, result.data, result.message);
    }

    if (result.message === 'Employee not found') {
      return notFound(res, result.message, createError(ERROR_CODES.NOT_FOUND.code, {
        resource: 'Employee',
        id: employeeId
      }));
    }

    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field,
      details: result.errors
    }));

  } catch (error) {
    logError('Error in updateEmployee controller', error, {
      employeeId: req.params.employeeId,
      body: req.body,
      userId: req.user?.userId
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Validation failed', {
        errors: error.errors,
        field: error.path
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to update employee'
    ));
  }
};

/**
 * Delete/deactivate employee
 * DELETE /api/employees/:employeeId
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const deleteEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const softDelete = req.query.softDelete !== 'false';

    if (!employeeId) {
      return badRequest(res, 'Employee ID is required');
    }

    const result = await employeeService.deleteEmployee(employeeId, softDelete);

    if (result.success) {
      logAuth('Employee deleted', req.user?.userId, {
        employeeId,
        softDelete,
        action: softDelete ? 'deactivated' : 'permanently_deleted'
      });

      return success(res, {}, result.message);
    }

    if (result.message === 'Employee not found') {
      return notFound(res, result.message, createError(ERROR_CODES.NOT_FOUND.code, {
        resource: 'Employee',
        id: employeeId
      }));
    }

    return badRequest(res, result.message);

  } catch (error) {
    logError('Error in deleteEmployee controller', error, {
      employeeId: req.params.employeeId,
      userId: req.user?.userId
    });

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to delete employee'
    ));
  }
};

/**
 * Update employee password
 * PUT /api/employees/:employeeId/password
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const updatePassword = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { body } = req;

    if (!employeeId) {
      return badRequest(res, 'Employee ID is required');
    }

    // Validate password data using Yup schema
    const validatedData = await updateEmployeePasswordSchema.validate(body, {
      stripUnknown: true,
      abortEarly: false
    });

    const result = await employeeService.updatePassword(employeeId, validatedData);

    if (result.success) {
      logAuth('Employee password updated', req.user?.userId, { employeeId });
      return success(res, {}, result.message);
    }

    if (result.message === 'Employee not found') {
      return notFound(res, result.message, createError(ERROR_CODES.NOT_FOUND.code, {
        resource: 'Employee',
        id: employeeId
      }));
    }

    if (result.message === 'Current password is incorrect') {
      logSecurity('Failed password update attempt', {
        employeeId,
        userId: req.user?.userId,
        reason: 'Invalid current password'
      });

      return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: result.field,
        details: result.errors
      }));
    }

    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field,
      details: result.errors
    }));

  } catch (error) {
    logError('Error in updatePassword controller', error, {
      employeeId: req.params.employeeId,
      userId: req.user?.userId
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Validation failed', {
        errors: error.errors,
        field: error.path
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to update password'
    ));
  }
};

/**
 * Employee login
 * POST /api/employees/login
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const login = async (req, res) => {
  try {
    const { body } = req;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Validate login credentials using Yup schema
    const validatedData = await employeeLoginSchema.validate(body, {
      stripUnknown: true,
      abortEarly: false
    });

    const result = await employeeService.employeeLogin(validatedData, {
      ipAddress,
      userAgent
    });

    if (result.success) {
      // Set HTTP-only cookie for refresh token (optional)
      if (result.data.tokens?.refreshToken) {
        res.cookie('refreshToken', result.data.tokens.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: validatedData.rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000
        });
      }

      logAuth('Employee login successful', result.data.employee.id, {
        email: result.data.employee.email,
        ipAddress
      });

      return success(res, {
        employee: result.data.employee,
        tokens: {
          accessToken: result.data.tokens.accessToken,
          expiresIn: result.data.tokens.expiresIn
        }
      }, 'Login successful', 200);
    }

    logAuth('Employee login failed', null, {
      identifier: validatedData.identifier,
      reason: result.message,
      ipAddress
    });

    return unauthorized(res, result.message, createError(ERROR_CODES.INVALID_CREDENTIALS.code, {
      requiresEmailVerification: result.requiresEmailVerification
    }));

  } catch (error) {
    logError('Error in login controller', error, {
      body: req.body,
      ipAddress: req.ip
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Validation failed', {
        errors: error.errors,
        field: error.path
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to login'
    ));
  }
};

/**
 * Update employee profile (self)
 * PUT /api/employees/profile
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const updateProfile = async (req, res) => {
  try {
    const { body } = req;
    const employeeId = req.user?.userId;

    if (!employeeId) {
      return unauthorized(res, 'Authentication required');
    }

    // Validate profile update data using Yup schema
    const validatedData = await employeeProfileUpdateSchema.validate(body, {
      stripUnknown: true,
      abortEarly: false
    });

    const result = await employeeService.updateEmployee(employeeId, validatedData, employeeId);

    if (result.success) {
      logAuth('Employee profile updated', employeeId, {
        updatedFields: Object.keys(validatedData)
      });

      return success(res, result.data, 'Profile updated successfully');
    }

    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field,
      details: result.errors
    }));

  } catch (error) {
    logError('Error in updateProfile controller', error, {
      body: req.body,
      userId: req.user?.userId
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Validation failed', {
        errors: error.errors,
        field: error.path
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to update profile'
    ));
  }
};

/**
 * Verify employee email
 * POST /api/employees/verify-email
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const verifyEmail = async (req, res) => {
  try {
    const { body } = req;

    // Validate verification token using Yup schema
    const validatedData = await verifyEmployeeEmailSchema.validate(body, {
      stripUnknown: true,
      abortEarly: false
    });

    const result = await employeeService.verifyEmail(validatedData.token);

    if (result.success) {
      logAuth('Employee email verified', result.data?.employeeId, {
        token: validatedData.token.substring(0, 10) + '...'
      });

      return success(res, {}, result.message);
    }

    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field
    }));

  } catch (error) {
    logError('Error in verifyEmail controller', error, {
      token: req.body.token?.substring(0, 10) + '...'
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Validation failed', {
        errors: error.errors
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to verify email'
    ));
  }
};

/**
 * Resend verification email
 * POST /api/employees/resend-verification
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const resendVerificationEmail = async (req, res) => {
  try {
    const { body } = req;

    // Validate email using Yup schema
    const validatedData = await resendVerificationEmailSchema.validate(body, {
      stripUnknown: true,
      abortEarly: false
    });

    const result = await employeeService.resendVerificationEmail(validatedData.email);

    if (result.success) {
      logAuth('Verification email resent', null, {
        email: validatedData.email
      });

      return success(res, {}, result.message);
    }

    if (result.message === 'Employee not found') {
      return notFound(res, result.message);
    }

    return badRequest(res, result.message);

  } catch (error) {
    logError('Error in resendVerificationEmail controller', error, {
      email: req.body.email
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Validation failed', {
        errors: error.errors
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to resend verification email'
    ));
  }
};

/**
 * Bulk create employees
 * POST /api/employees/bulk
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const bulkCreateEmployees = async (req, res) => {
  try {
    const { body } = req;
    const createdBy = req.user?.userId;

    // Validate bulk employee data using Yup schema
    const validatedData = await bulkCreateEmployeesSchema.validate(body, {
      stripUnknown: true,
      abortEarly: false
    });

    const result = await employeeService.bulkCreateEmployees(validatedData, createdBy);

    if (result.success) {
      logAuth('Bulk employee creation', createdBy, {
        count: result.data.created,
        failed: result.data.failed
      });

      return created(res, result.data, result.message);
    }

    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      details: result.errors
    }));

  } catch (error) {
    logError('Error in bulkCreateEmployees controller', error, {
      userId: req.user?.userId
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Validation failed', {
        errors: error.errors
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to create employees in bulk'
    ));
  }
};

/**
 * Bulk update employee status
 * PUT /api/employees/bulk/status
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const bulkUpdateStatus = async (req, res) => {
  try {
    const { body } = req;
    const updatedBy = req.user?.userId;

    // Validate bulk update data using Yup schema
    const validatedData = await bulkUpdateEmployeeStatusSchema.validate(body, {
      stripUnknown: true,
      abortEarly: false
    });

    const result = await employeeService.bulkUpdateStatus(validatedData, updatedBy);

    if (result.success) {
      logAuth('Bulk employee status update', updatedBy, {
        count: result.data.updated,
        status: validatedData.isActive ? 'activated' : 'deactivated'
      });

      return success(res, result.data, result.message);
    }

    return badRequest(res, result.message);

  } catch (error) {
    logError('Error in bulkUpdateStatus controller', error, {
      body: req.body,
      userId: req.user?.userId
    });

    if (error.name === 'ValidationError') {
      return badRequest(res, 'Validation failed', {
        errors: error.errors
      });
    }

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to update employee status'
    ));
  }
};

/**
 * Get employee statistics
 * GET /api/employees/stats/overview
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const getStatistics = async (req, res) => {
  try {
    const result = await employeeService.getEmployeeStatistics();

    if (result.success) {
      return success(res, result.data, result.message);
    }

    return badRequest(res, result.message);

  } catch (error) {
    logError('Error in getStatistics controller', error, {
      userId: req.user?.userId
    });

    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to retrieve statistics'
    ));
  }
};

module.exports = {
  createEmployee,
  getEmployee,
  getAllEmployees,
  updateEmployee,
  deleteEmployee,
  updatePassword,
  login,
  updateProfile,
  verifyEmail,
  resendVerificationEmail,
  bulkCreateEmployees,
  bulkUpdateStatus,
  getStatistics
};
