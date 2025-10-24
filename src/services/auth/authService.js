/**
 * File: src/services/auth/authService.js
 * Authentication Service - MySQL2 Business Logic
 *
 * This file contains all authentication-related business logic.
 * It handles user registration, login, logout, and profile management.
 *
 * For beginners:
 * - Services contain business logic and coordinate between controllers and models
 * - This service uses MySQL2 models for database operations
 * - Yup schemas are used for data validation
 * - JWT tokens are used for user authentication
 * - Uses functional programming instead of classes
 */

const bcrypt = require('bcryptjs');
const { UserModel, SessionModel, EmployeeRoleModel } = require('../../models');
const jwtService = require('./jwtService');
const { Auth: AuthSchemas } = require('../../schemas');
const { schemas } = require('../../schemas');
const EmployeeModel = require('../../models/employee/Employee');
const config = require('../../../config/environment');
const EmployeeSessionModel = require('../../models/employee/EmployeeSession');
const { isEmpty } = require('lodash');
const { createUserPayload } = require('../../../config/jwt');

/**
 * Register a new user
 *
 * @param {Object} userData - User registration data
 * @param {Object} options - Registration options
 * @returns {Promise<Object>} Registration result
 */
const registerUser = async (userData, options = {}) => {
  try {
    const { ipAddress, userAgent } = options;

    // Validate registration data using Yup
    const validatedData = await schemas.auth.register.validate(userData, {
      stripUnknown: true,
      abortEarly: false
    });

    // Check if user already exists
    const existingUser = await UserModel.findByEmail(validatedData.email);
    if (existingUser) {
      return {
        success: false,
        message: 'User with this email already exists',
        field: 'email'
      };
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(
      validatedData.password,
      config.auth.bcryptRounds
    );

    // Create user
    const newUser = await UserModel.create({
      ...validatedData,
      password: hashedPassword,
      registrationIp: ipAddress,
      isVerified: false,
      isActive: true
    });

    if (!newUser.success) {
      return {
        success: false,
        message: 'Failed to create user account',
        error: newUser.error
      };
    }

    // Generate verification token if email verification is enabled
    let verificationToken = null;
    if (config.features.emailVerificationEnabled) {
      verificationToken = await UserModel.generateVerificationToken(newUser.data.id);
    }

    // Prepare response (exclude sensitive data)
    const userResponse = {
      id: newUser.data.id,
      email: newUser.data.email,
      firstName: newUser.data.firstName,
      lastName: newUser.data.lastName,
      isVerified: newUser.data.isVerified,
      isActive: newUser.data.isActive,
      createdAt: newUser.data.createdAt
    };

    return {
      success: true,
      message: 'User registered successfully',
      data: {
        user: userResponse,
        requiresEmailVerification: config.features.emailVerificationEnabled,
        verificationToken: config.features.emailVerificationEnabled ? verificationToken : null
      }
    };

  } catch (error) {
    console.error('Error in registerUser:', error);

    // Handle Yup validation errors
    if (error.name === 'ValidationError') {
      return {
        success: false,
        message: 'Validation failed',
        errors: error.errors,
        field: error.path
      };
    }

    return {
      success: false,
      message: 'Registration failed',
      error: error.message
    };
  }
};

/**
 * Authenticate user login
 *
 * @param {Object} loginData - Login credentials
 * @param {Object} options - Login options
 * @returns {Promise<Object>} Authentication result
 */
const loginUser = async (loginData, options = {}) => {
  try {
    const { ipAddress, userAgent, rememberMe = false } = options;

    // Validate login data using Yup
    const validatedData = await schemas.auth.login.validate(loginData, {
      stripUnknown: true,
      abortEarly: false
    });

    // Find user by email
    const user = await EmployeeModel.findByEmail(validatedData.email, true);
    if (!user) {
      // Record failed login attempt
      // await UserModel.recordLoginAttempt(validatedData.email, ipAddress, false);

      return {
        success: false,
        message: 'Invalid email or password'
      };
    }

    // Check if account is locked
    // if (user.isLocked) {
    //   return {
    //     success: false,
    //     message: `Account is locked due to too many failed login attempts. Try again after ${new Date(user.lockUntil).toLocaleString()}`
    //   };
    // }

    // Check if account is active
    if (!user.isActive) {
      return {
        success: false,
        message: 'Account is deactivated. Please contact support.'
      };
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(validatedData.password, user.password);

    if (!isPasswordValid) {
      // Record failed login attempt
      // await UserModel.recordLoginAttempt(user.id, ipAddress, false);

      return {
        success: false,
        message: 'Invalid email or password'
      };
    }

    // Check if email verification is required
    if (config.features.emailVerificationEnabled && !user.isVerified) {
      return {
        success: false,
        message: 'Please verify your email before logging in',
        requiresEmailVerification: true
      };
    }

    const newPayload = createUserPayload(user);

    // const tokenOptions = {
    //   accessToken: { type: 'access' },
    //   refreshToken: { type: 'refresh' }
    // }

    const tokenPair = jwtService.generateTokenPair(newPayload);
    // Store the new refresh token (as plain text to match current storage method)
    const newExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    // Create session record
    const sessionData = {
      userId: user.id,
      token: tokenPair.accessToken,
      refreshToken: tokenPair.refreshToken,
      ipAddress: ipAddress,
      userAgent: userAgent,
      expiresAt: newExpiresAt,
      isActive: true
    };
    const session = await EmployeeSessionModel.create(sessionData);

    if (isEmpty(session)) {
      return {
        success: false,
        message: 'Failed to create session',
        error: session.error
      };
    }

    // get roles here
    // Get user roles and Permission's here
    const rolesResult = await EmployeeRoleModel.getUserRoles(user.id, {
      includeInactive: false,
      includeExpired: false,
      includePermissions: true
    });

    // Update user last login
    //  await EmployeeSessionModel.updateLastLogin(user.id, ipAddress);

    // Prepare user response (exclude sensitive data)
    const userResponse = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      isVerified: user.isVerified,
      isActive: user.isActive,
      lastLoginAt: new Date()
    };

    const roleResponse = {
      role_id: rolesResult.data.primary_role.role_id || null,
      role_name: rolesResult.data.primary_role.role_name || null,
      role_description: rolesResult.data.primary_role.role_description || null,
      roles: rolesResult.data.roles || []
    };
    return {
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        tokens: {
          ...tokenPair
        },
        session: {
          id: session.id,
          expiresAt: sessionData.expiresAt
        },
        roleData: roleResponse || {}
      }
    };

  } catch (error) {
    console.error('Error in loginUser:', error);

    // Handle Yup validation errors
    if (error.name === 'ValidationError') {
      return {
        success: false,
        message: 'Validation failed',
        errors: error.errors,
        field: error.path
      };
    }

    return {
      success: false,
      message: 'Login failed',
      error: error.message
    };
  }
};

/**
 * Logout user and invalidate session
 *
 * @param {string} userId - User ID
 * @param {string} sessionToken - Session token to invalidate
 * @param {Object} options - Logout options
 * @returns {Promise<Object>} Logout result
 */

/**
 * Logout user and invalidate refresh token
 *
 * @param {string} userId
 * @param {string} sessionToken
 * @param {Object} options
 * @returns {Promise<Object>}
 */
const logoutUser = async (userId, sessionToken, options = {}) => {
  try {
    const { logoutAllSessions = false, ipAddress } = options;

    if (logoutAllSessions) {
      // Invalidate all sessions for the user
      const result = await EmployeeSessionModel.revokeAllUserSessions(userId, 'logout_all');

      if (!result.success) {
        return {
          success: false,
          message: 'Failed to logout from all sessions',
          error: result.error
        };
      }

      // Also revoke refresh tokens
      await EmployeeModel.revokeRefreshToken(userId);

      return {
        success: true,
        message: 'Logged out from all sessions',
        data: {
          sessionsInvalidated: result.data?.sessionsRevoked || 1
        }
      };
    } else {
      // Find and invalidate the specific session by token
      let sessionId = null;

      try {
        // First try to find the session by access token
        const session = await EmployeeSessionModel.findByToken(sessionToken);
        if (session && session.success) {
          sessionId = session.id;

          // Revoke the specific session by token
          const revokeResult = await EmployeeSessionModel.revokeSessionByToken(sessionToken, 'logout');

          if (revokeResult.success === false) {
            return {
              success: false,
              message: 'Failed to revoke session',
              error: revokeResult.error
            };
          }
        }

        // Also revoke refresh token for this user
        await EmployeeModel.revokeRefreshToken(userId);

        return {
          success: true,
          message: 'Logged out successfully',
          data: {
            sessionId: sessionId
          }
        };
      } catch (sessionError) {
        // If session lookup fails, still revoke refresh token and return success
        console.warn('Session lookup failed during logout, but continuing:', sessionError.message);

        await EmployeeModel.revokeRefreshToken(userId);

        return {
          success: true,
          message: 'Logged out successfully (session Error)',
          data: {
            sessionId: null
          }
        };
      }
    }
  } catch (error) {
    console.error('❌ Error in logoutUser:', error);
    return {
      success: false,
      message: 'Logout failed',
      error: error.message
    };
  }
};

/**
 * Refresh authentication tokens
 *
 * @param {string} refreshToken
 * @param {Object} options
 * @returns {Promise<Object>}
 */
const refreshTokens = async (refreshToken, options = {}) => {
  try {
    const { sessionId, ipAddress, userAgent } = options;

    // Verify refresh token structure (JWT)
    const tokenPayload = jwtService.verifyRefreshToken(refreshToken);
    if (isEmpty(tokenPayload)) {
      console.log('❌ Invalid refresh token payload');
      return { success: false, message: 'Invalid refresh token' };
    }

    // Use sessionId from request if provided, otherwise fall back to token sessionId
    const validationSessionId = sessionId || tokenPayload.sessionId;

    // Find employee
    const user = await EmployeeModel.findById(tokenPayload.userId);
    if (!user || !user.isActive) {
      console.log('❌ User not found or inactive:', tokenPayload.userId);
      return { success: false, message: 'User not found or inactive' };
    }

    // Retrieve stored hashed refresh token with session validation
    const record = await EmployeeSessionModel.getRefreshTokenByEmployeeId(tokenPayload.userId, validationSessionId);
    if (!record || new Date(record.expires_at) <= new Date()) {
      console.log('❌ Refresh token expired or revoked');
      return { success: false, message: 'Refresh token expired or revoked' };
    }

    // Compare provided refresh token with stored token
    // Note: Currently storing refresh tokens as plain text, not hashed
    const isMatch = (refreshToken === record.refresh_token);

    if (!isMatch) {
      return { success: false, message: 'Invalid refresh token' };
    }

    // Generate new token pair using JWT service utility
    // const newPayload = {
    //   userId: user.employeePK,
    //   email: user.email,
    //   role: user.role || 'employee',
    //   sessionId: record.session_id
    // };

    const newPayload = createUserPayload(user);

    // const tokenOptions = {
    //   accessToken: { tokenType: 'access' },
    //   refreshToken: { tokenType: 'refresh' }
    // }

    const tokenPair = jwtService.generateTokenPair(newPayload);

    // Store the new refresh token (as plain text to match current storage method)
    const newExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days


    // Update the refresh token in database (using session ID as the record ID)
    const updateResult = await EmployeeSessionModel.updateRefreshToken(
      record.id,
      tokenPair.refreshToken, // Store as plain text
      newExpiresAt
    );

    if (!updateResult) {
      console.log('❌ Failed to update refresh token in database');
      return { success: false, message: 'Failed to update refresh token' };
    }

    // Update session activity
    await EmployeeSessionModel.updateLastActivity(record.session_id, {
      ipAddress,
      userAgent
    });

    return {
      success: true,
      message: 'Tokens refreshed successfully',
      data: {
        tokens: {
          ...tokenPair
        },
        ...user,
        session: {
          sessionId: record.session_id,
          lastActivity: new Date().toISOString()
        }
      }
    };
  } catch (error) {
    console.error('❌ Error in refreshTokens:', error);

    if (error.name === 'JsonWebTokenError') {
      return { success: false, message: 'Invalid refresh token format' };
    }
    if (error.name === 'TokenExpiredError') {
      return { success: false, message: 'Refresh token has expired' };
    }

    return { success: false, message: 'Token refresh failed', error: error.message };
  }
};


/**
 * Verify user email
 *
 * @param {string} token - Email verification token
 * @returns {Promise<Object>} Verification result
 */
const verifyEmail = async (token) => {
  try {
    // Validate token using Yup
    const validatedData = await AuthSchemas.emailVerificationSchema.validate({ token });

    // Verify the token and get user
    const result = await UserModel.verifyEmailToken(validatedData.token);

    return {
      success: result.success,
      message: result.success ? 'Email verified successfully' : result.message,
      data: result.success ? { userId: result.data?.userId } : null
    };

  } catch (error) {
    console.error('Error in verifyEmail:', error);

    // Handle Yup validation errors
    if (error.name === 'ValidationError') {
      return {
        success: false,
        message: 'Invalid verification token format',
        field: error.path
      };
    }

    return {
      success: false,
      message: 'Email verification failed',
      error: error.message
    };
  }
};

/**
 * Get user profile information
 *
 * @param {string} userId - User ID
 * @param {Object} options - Profile options
 * @returns {Promise<Object>} Profile result
 */
const getUserProfile = async (userId, options = {}) => {
  try {
    const { includeStats = false } = options;

    // Find employee by ID
    const employee = await EmployeeModel.findById(userId);

    if (!employee) {
      console.log('❌ Employee not found for userId:', userId);
      return {
        success: false,
        message: 'Employee not found'
      };
    }

    // Prepare employee profile response (exclude sensitive data)
    const userProfile = {
      id: employee.id,
      username: employee.username,
      email: employee.email,
      firstName: employee.firstName,
      lastName: employee.lastName,
      fullName: employee.fullName,
      employeeId: employee.employeeId,
      phone: employee.phone,
      emailVerified: employee.emailVerified,
      emailVerifiedAt: employee.emailVerifiedAt,
      isActive: employee.isActive,
      shiftStart: employee.shiftStart,
      shiftEnd: employee.shiftEnd,
      createdAt: employee.createdAt,
      updatedAt: employee.updatedAt
    };

    // Include statistics if requested
    let stats = null;
    if (includeStats) {
      try {
        // You can add employee statistics here if needed
        // const employeeStats = await EmployeeModel.getStatistics(userId);
        // stats = employeeStats.data || null;
        stats = {
          totalSessions: 0,
          lastLoginAt: null
          // Add more stats as needed
        };
      } catch (statsError) {
        console.warn('Failed to fetch employee stats:', statsError.message);
        stats = null;
      }
    }

    return {
      success: true,
      message: 'Profile retrieved successfully',
      data: {
        profile: userProfile,
        stats: stats
      }
    };

  } catch (error) {
    console.error('Error in getUserProfile:', error);
    return {
      success: false,
      message: 'Failed to retrieve profile',
      error: error.message
    };
  }
};

/**
 * Update user profile
 *
 * @param {string} userId - User ID
 * @param {Object} updateData - Profile update data
 * @returns {Promise<Object>} Update result
 */
const updateUserProfile = async (userId, updateData) => {
  try {
    // Validate update data using Yup
    const validatedData = await AuthSchemas.profileUpdateSchema.validate(updateData, {
      stripUnknown: true,
      abortEarly: false
    });

    // Update user profile
    const result = await UserModel.update(userId, validatedData);

    if (!result.success) {
      return {
        success: false,
        message: 'Failed to update profile',
        error: result.error
      };
    }

    // Get updated user data
    const updatedUser = await UserModel.findById(userId);

    return {
      success: true,
      message: 'Profile updated successfully',
      data: {
        profile: {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          isVerified: updatedUser.isVerified,
          updatedAt: new Date()
        }
      }
    };

  } catch (error) {
    console.error('Error in updateUserProfile:', error);

    // Handle Yup validation errors
    if (error.name === 'ValidationError') {
      return {
        success: false,
        message: 'Validation failed',
        errors: error.errors,
        field: error.path
      };
    }

    return {
      success: false,
      message: 'Profile update failed',
      error: error.message
    };
  }
};

/**
 * Get user sessions
 *
 * @param {string} userId - User ID
 * @param {Object} options - Session options
 * @returns {Promise<Object>} Sessions result
 */
const getUserSessions = async (userId, options = {}) => {
  try {
    const { includeInactive = false, page = 1, limit = 10 } = options;

    const sessionsResult = await SessionModel.getUserSessions(userId, {
      includeInactive,
      page,
      limit
    });

    return {
      success: sessionsResult.success,
      message: sessionsResult.success ? 'Sessions retrieved successfully' : sessionsResult.message,
      data: sessionsResult.data
    };

  } catch (error) {
    console.error('Error in getUserSessions:', error);
    return {
      success: false,
      message: 'Failed to retrieve sessions',
      error: error.message
    };
  }
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  refreshTokens,
  verifyEmail,
  getUserProfile,
  updateUserProfile,
  getUserSessions
};
