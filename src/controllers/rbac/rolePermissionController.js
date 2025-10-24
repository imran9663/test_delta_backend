/**
 * File: src/controllers/rbac/rolePermissionController.js
 * Role Permission Controller - HTTP Request Handlers
 *
 * This file handles HTTP requests for role-permission assignment endpoints.
 * It manages the relationship between roles and their assigned permissions.
 *
 * For beginners:
 * - Controllers handle HTTP requests and responses for role-permission operations
 * - They manage permission assignments to roles and permission queries
 * - Uses functional programming approach with individual handler functions
 * - Each function handles one specific role-permission endpoint
 */

const rolePermissionService = require('../../services/rbac/rolePermissionService');
const { success, error, created, badRequest, unauthorized, notFound } = require('../../utils/apiResponse');
const { logError, logAuth, logSecurity } = require('../../utils/logger');
const { ERROR_CODES, createError } = require('../../utils/errorCodes');
const { calculatePagination, isEmpty } = require('../../utils/helpers');
const { PAGINATION } = require('../../utils/constants');

/**
 * Assign permissions to role
 * POST /api/roles/:roleId/permissions
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const assignPermissions = async (req, res) => {
  try {
    const { roleId } = req.params;
    const { permissionIds } = req.body;
    const assignedBy = req.user?.userId;

    if (!assignedBy) {
      return unauthorized(res, 'Authentication required', createError(ERROR_CODES.UNAUTHORIZED.code));
    }

    if (isEmpty(roleId)) {
      return badRequest(res, 'Role ID is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'roleId',
        details: 'Role ID parameter is required'
      }));
    }

    if (!permissionIds || !Array.isArray(permissionIds) || permissionIds.length === 0) {
      return badRequest(res, 'Permission IDs array is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'permissionIds',
        details: 'Permission IDs must be provided as a non-empty array'
      }));
    }

    // Call role permission service
    const result = await rolePermissionService.assignPermissionsToRole(roleId, permissionIds, assignedBy);

    if (result.success) {
      logAuth('Permissions assigned to role', assignedBy, {
        roleId,
        permissionsCount: permissionIds.length
      });
      logSecurity('Role permissions modified - assignment', {
        assignedBy,
        roleId,
        permissionsAdded: permissionIds.length
      });
      return created(res, result.data, result.message);
    }

    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field,
      details: result.errors
    }));

  } catch (error) {
    logError('Error in assignPermissions controller', error, {
      roleId: req.params.roleId,
      body: req.body,
      assignedBy: req.user?.userId
    });
    return res.status(500).json({
      success: false,
      message: 'Internal server error during permission assignment',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Remove permissions from role
 * DELETE /api/roles/:roleId/permissions
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const removePermissions = async (req, res) => {
  try {
    const { roleId } = req.params;
    const { permissionIds } = req.body;
    const removedBy = req.user?.userId;

    if (!removedBy) {
      return unauthorized(res, 'Authentication required', createError(ERROR_CODES.UNAUTHORIZED.code));
    }

    if (isEmpty(roleId)) {
      return badRequest(res, 'Role ID is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'roleId',
        details: 'Role ID parameter is required'
      }));
    }

    if (!permissionIds || !Array.isArray(permissionIds) || permissionIds.length === 0) {
      return badRequest(res, 'Permission IDs array is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'permissionIds',
        details: 'Permission IDs must be provided as a non-empty array'
      }));
    }

    // Call role permission service
    const result = await rolePermissionService.removePermissionsFromRole(roleId, permissionIds, removedBy);

    if (result.success) {
      logAuth('Permissions removed from role', removedBy, {
        roleId,
        permissionsCount: permissionIds.length
      });
      logSecurity('Role permissions modified - removal', {
        removedBy,
        roleId,
        permissionsRemoved: permissionIds.length
      });
      return success(res, result.data, result.message);
    }

    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field,
      details: result.errors
    }));

  } catch (error) {
    logError('Error in removePermissions controller', error, {
      roleId: req.params.roleId,
      body: req.body,
      removedBy: req.user?.userId
    });
    return res.status(500).json({
      success: false,
      message: 'Internal server error during permission removal',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
/**
 * Update role permissions (add and/or remove)
 *
 * @route   PATCH /api/rbac/roles/:id/permissions
 * @access  Private (Requires: manage_permissions)
 */
const updateRolePermissions = async (req, res) => {
  try {
    const roleId = parseInt(req.params.id);
    const permissionUpdates = {
      add: req.body.add || [],
      remove: req.body.remove || []
    };
    console.log('🚀 ~ updateRolePermissions ~ permissionUpdates:', permissionUpdates);
    if (isEmpty(roleId)) {
      return badRequest(res, 'Role ID is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'roleId',
        details: 'Role ID parameter is required'
      }));
    }
    if (!(permissionUpdates.add && permissionUpdates.remove) || isEmpty(permissionUpdates.add.concat(permissionUpdates.remove))) {
      return badRequest(res, 'Permission IDs array is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'permissionIds',
        details: 'Permission IDs must be provided as a non-empty array'
      }));
    }

    const updatedBy = req.user.userId; // From JWT middleware

    if (!updatedBy) {
      return unauthorized(res, 'Authentication required', createError(ERROR_CODES.UNAUTHORIZED.code));
    }
    // Call service
    const result = await rolePermissionService.updateRolePermissions(
      roleId,
      permissionUpdates,
      updatedBy
    );
    if (result.success) {
      logAuth('Permissions removed from role', updatedBy, {
        roleId,
        permissionsCount: [...permissionUpdates.add, ...permissionUpdates.remove].length
      });
      logSecurity('Role permissions modified ', {
        updatedBy,
        roleId,
        permissionsCountUpdated: [...permissionUpdates.add, ...permissionUpdates.remove].length
      });
      return success(res, result.data, result.message);
    }

    return badRequest(res, result.message, createError(ERROR_CODES.VALIDATION_FAILED.code, {
      field: result.field,
      details: result.errors
    }));


  } catch (error) {
    console.error('Error in updateRolePermissions controller:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

/**
 * Get role's permissions
 * GET /api/roles/:roleId/permissions
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const getRolePermissions = async (req, res) => {
  try {
    const { roleId } = req.params;
    const includeInactive = req.query.includeInactive === true;
    const includeExpired = req.query.includeExpired === true;
    const includeInherited = req.query.includeInherited !== false; // Default true
    const groupByModule = req.query.groupByModule === true;

    if (isEmpty(roleId)) {
      return badRequest(res, 'Role ID is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'roleId',
        details: 'Role ID parameter is required'
      }));
    }

    // Call role permission service
    const result = await rolePermissionService.getRolePermissions(roleId, {
      includeInactive,
      includeExpired,
      includeInherited,
      groupByModule
    });

    if (result.success) {
      return success(res, result.data, result.message);
    }

    return notFound(res, result.message, createError(ERROR_CODES.RESOURCE_NOT_FOUND.code));

  } catch (error) {
    logError('Error in getRolePermissions controller', error, {
      roleId: req.params.roleId,
      query: req.query
    });
    return res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving role permissions',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Get roles that have a specific permission
 * GET /api/permissions/:permissionId/roles
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const getPermissionRoles = async (req, res) => {
  try {
    const { permissionId } = req.params;
    const includeInactive = req.query.includeInactive === 'true';
    const includeExpired = req.query.includeExpired === 'true';
    const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
    const limit = Math.min(parseInt(req.query.limit) || 50, PAGINATION.MAX_LIMIT);

    if (isEmpty(permissionId)) {
      return badRequest(res, 'Permission ID is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'permissionId',
        details: 'Permission ID parameter is required'
      }));
    }

    // Call role permission service
    const result = await rolePermissionService.getPermissionRoles(permissionId, {
      includeInactive,
      includeExpired,
      page,
      limit
    });

    if (result.success) {
      // Enhance with pagination metadata if not provided by service
      const pagination = result.data.pagination ||
                calculatePagination(page, limit, result.data.totalCount || 0);

      return success(res, result.data, result.message, 200, { pagination });
    }

    return notFound(res, result.message, createError(ERROR_CODES.RESOURCE_NOT_FOUND.code));

  } catch (error) {
    logError('Error in getPermissionRoles controller', error, {
      permissionId: req.params.permissionId,
      query: req.query
    });
    return res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving permission roles',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Check if role has specific permission
 * GET /api/roles/:roleId/permissions/:permissionId/check
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const checkRolePermission = async (req, res) => {
  try {
    const { roleId, permissionId } = req.params;

    if (isEmpty(roleId) || isEmpty(permissionId)) {
      return badRequest(res, 'Role ID and Permission ID are required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: isEmpty(roleId) ? 'roleId' : 'permissionId',
        details: 'Both role ID and permission ID parameters are required'
      }));
    }

    // Call role permission service
    const result = await rolePermissionService.checkRoleHasPermission(roleId, permissionId);

    if (result.success) {
      return success(res, result.data, result.message);
    }

    return badRequest(res, result.message);

  } catch (error) {
    logError('Error in checkRolePermission controller', error, {
      roleId: req.params.roleId,
      permissionId: req.params.permissionId
    });
    return res.status(500).json({
      success: false,
      message: 'Internal server error during permission check',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Sync inherited permissions for a role
 * POST /api/roles/:roleId/permissions/sync-inherited
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const syncInheritedPermissions = async (req, res) => {
  try {
    const { roleId } = req.params;
    const syncedBy = req.user?.userId;

    if (!syncedBy) {
      return unauthorized(res, 'Authentication required', createError(ERROR_CODES.UNAUTHORIZED.code));
    }

    if (isEmpty(roleId)) {
      return badRequest(res, 'Role ID is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'roleId',
        details: 'Role ID parameter is required'
      }));
    }

    // Call role permission service
    const result = await rolePermissionService.syncInheritedPermissions(roleId);

    if (result.success) {
      logAuth('Inherited permissions synced for role', syncedBy, {
        roleId,
        added: result.data.added,
        removed: result.data.removed
      });
      logSecurity('Role inherited permissions synchronized', {
        syncedBy,
        roleId,
        changesCount: result.data.added + result.data.removed
      });
      return success(res, result.data, result.message);
    }

    return badRequest(res, result.message);

  } catch (error) {
    logError('Error in syncInheritedPermissions controller', error, {
      roleId: req.params.roleId,
      syncedBy: req.user?.userId
    });
    return res.status(500).json({
      success: false,
      message: 'Internal server error during permission sync',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Get effective permissions for a role (including inherited)
 * GET /api/roles/:roleId/permissions/effective
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const getEffectiveRolePermissions = async (req, res) => {
  try {
    const { roleId } = req.params;
    const includeExpired = req.query.includeExpired === 'true';
    const groupByModule = req.query.groupByModule === 'true';

    if (isEmpty(roleId)) {
      return badRequest(res, 'Role ID is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'roleId',
        details: 'Role ID parameter is required'
      }));
    }

    // Call role permission service
    const result = await rolePermissionService.getEffectiveRolePermissions(roleId, {
      includeExpired,
      groupByModule
    });

    if (result.success) {
      return success(res, result.data, result.message);
    }

    return notFound(res, result.message, createError(ERROR_CODES.RESOURCE_NOT_FOUND.code));

  } catch (error) {
    logError('Error in getEffectiveRolePermissions controller', error, {
      roleId: req.params.roleId,
      query: req.query
    });
    return res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving effective permissions',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Bulk assign permissions to role
 * POST /api/roles/:roleId/permissions/bulk
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const bulkAssignPermissions = async (req, res) => {
  try {
    const { roleId  } = req.params;
    const { permissionIds, conditions, expiresAt } = req.body;
    const assignedBy = req.user?.userId;

    if (!assignedBy) {
      return unauthorized(res, 'Authentication required', createError(ERROR_CODES.UNAUTHORIZED.code));
    }

    if (isEmpty(roleId)) {
      return badRequest(res, 'Role ID is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'roleId',
        details: 'Role ID parameter is required'
      }));
    }

    if (!permissionIds || !Array.isArray(permissionIds) || permissionIds.length === 0) {
      return badRequest(res, 'Permission IDs array is required', createError(ERROR_CODES.VALIDATION_FAILED.code, {
        field: 'permissionIds',
        details: 'Permission IDs must be provided as a non-empty array'
      }));
    }

    // Call role permission service
    const result = await rolePermissionService.bulkAssignPermissions(roleId, permissionIds, {
      grantedBy: assignedBy,
      conditions,
      expiresAt
    });

    if (result.success) {
      logAuth('Bulk permissions assigned to role', assignedBy, {
        roleId,
        totalPermissions: permissionIds.length,
        assigned: result.data.assigned
      });
      logSecurity('Bulk role permission assignment', {
        assignedBy,
        roleId,
        permissionsCount: result.data.assigned
      });
      return created(res, result.data, result.message);
    }

    return badRequest(res, result.message);

  } catch (error) {
    logError('Error in bulkAssignPermissions controller', error, {
      roleId: req.params.roleId,
      permissionsCount: req.body.permissionIds?.length
    });
    return res.status(500).json({
      success: false,
      message: 'Internal server error during bulk permission assignment',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Get role-permission assignment statistics
 * GET /api/role-permissions/stats
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const getRolePermissionStatistics = async (req, res) => {
  try {
    // Call role permission service
    const result = await rolePermissionService.getRolePermissionStatistics();

    if (result.success) {
      return success(res, result.data, result.message);
    }

    return badRequest(res, result.message);

  } catch (error) {
    logError('Error in getRolePermissionStatistics controller', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  assignPermissions,
  removePermissions,
  getRolePermissions,
  getPermissionRoles,
  checkRolePermission,
  syncInheritedPermissions,
  getEffectiveRolePermissions,
  bulkAssignPermissions,
  getRolePermissionStatistics,
  updateRolePermissions
};
