

const passwordService = require('../../services/auth/passwordService');
const { sendForgotEmail } = require('../../services/email/employeeEmailService');
const { badRequest, success, internalServerError } = require('../../utils/apiResponse');
const { createError, ERROR_CODES } = require('../../utils/errorCodes');
const { logAuth, logSecurity, logError } = require('../../utils/logger');
/**
 * Validate password reset token
 * POST /api/auth/password/validate-token
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const validateEmailResetToken = async (req, res) => {
  try {

    const { params } = req;
    const result = await passwordService.validateEmailResetToken(params);
    // Call password service

    if (result.success) {
      logAuth('Password reset token validated', null);
      return success(res, result.data, result.message);
    }

    logSecurity('Invalid password reset token used');
    return badRequest(res, result.message, createError(ERROR_CODES.TOKEN_INVALID.code, {
      field: result.field,
      details: result.errors
    }));

  } catch (error) {
    logError('Error in validateResetToken controller', error);
    return internalServerError(res, 'Internal server error', createError(
      ERROR_CODES.INTERNAL_SERVER_ERROR.code,
      'Failed to create employee',
      process.env.NODE_ENV === 'development' ? { error: error.message } : {}
    ));
  }
};
/**
 * Request password reset
 * POST /api/auth/password/reset-request
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const requestReset = async (req, res) => {
  try {
    const { body } = req;
    // const ipAddress = req.ip || req.connection.remoteAddress;
    const ipAddress = '109.81.197.26';
    const userAgent = req.get('User-Agent');

    // Call password service
    const result = await passwordService.requestPasswordReset(body, {
      ipAddress,
      userAgent
    });

    if (result && result?.data?.resetToken) {
      // send the email to as per request
      const employeeData = {
        firstName: result.data.firstName,
        expiryTime: result.data.expiresAt,
        email: body.email,
        ipAddress: ipAddress
      };
      sendForgotEmail(employeeData, result.data.resetToken);
    }

    if (result.success) {
      logAuth('Password reset requested', null, { email: body.email, ipAddress });
      logSecurity('Password reset request', { email: body.email, ipAddress });
      return success(res, {
        email: result.data.email,
        requestedAt: result.data.requestedAt
      }, result.message);
    }

    logSecurity('Password reset request failed', { email: body.email, reason: result.message, ipAddress });
    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field,
      details: result.errors
    }));

  } catch (error) {
    logError('Error in requestReset controller', error, { body: req.body, ipAddress: req.ip });
    return res.status(500).json({
      success: false,
      message: 'Internal server error during reset request',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Change user password (authenticated users)
 * PUT /api/auth/password/change
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const resetPassword = async (req, res) => {
  try {
    const { body } = req;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Call password service
    const result = await passwordService.resetPassword(body, {
      ipAddress, userAgent
    });


    if (result.success) {
      logAuth('Password reset successful', result.data.userId, { ipAddress });
      logSecurity('Password reset completed', { userId: result.data.userId, ipAddress });
      return success(res, result.data, result.message);
    }

    logSecurity('Password reset attempt failed', { reason: result.message, ipAddress, token: body.token?.substring(0, 10) + '...' });
    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field,
      details: result.errors
    }));

  } catch (error) {
    logError('Error in changePassword controller', error, { employeeId: req.user?.id });
    return res.status(500).json({
      success: false,
      message: 'Internal server error during password change',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
module.exports = {
  validateEmailResetToken, resetPassword, requestReset
};
