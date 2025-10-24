/**
 * File: src/routes/rbac/index.js
 * RBAC Routes - Complete Role, Permission, and User-Role Management
 *
 * This file contains all RBAC-related routes organized in three main sections:
 * 1. Role Management (roleRoutes)
 * 2. Permission Management (permissionRoutes)
 * 3. User-Role Assignment (userRoleRoutes)
 *
 * All routes require JWT authentication and appropriate permissions.
 * Updated to use express-validator consistently.
 */

const express = require('express');
const router = express.Router();

// ============================================================================
// IMPORT CONTROLLERS
// ============================================================================
const roleController = require('../../controllers/rbac/roleController');
const permissionController = require('../../controllers/rbac/permissionController');
const employeeRoleController = require('../../controllers/rbac/employeeRoleController');
const rolePermissionController = require('../../controllers/rbac/rolePermissionController');
// ============================================================================
// IMPORT MIDDLEWARE
// ============================================================================
const authMiddleware = require('../../middleware/auth');
const rateLimiter = require('../../middleware/rateLimiter');

// ============================================================================
// IMPORT VALIDATION SCHEMAS (express-validator style)
// ============================================================================
const {
  roleValidators,
  permissionValidators,
  employeeRoleValidators,
  rolePermissionValidators
} = require('../../validators/rbac/roleValidator');

// ============================================================================
// APPLY AUTHENTICATION MIDDLEWARE
// ============================================================================
router.use(authMiddleware.authenticateToken);

// ============================================================================
// ROLE MANAGEMENT ROUTES
// ============================================================================

/**
 * POST /api/rbac/roles
 * Create a new role
 * Required Permission: roles.create
 */
router.post(
  '/roles',
  rateLimiter.generalLimiter,
  roleValidators.createRoleValidator,
  roleController.createRole
);
/**
 * POST /api/rbac/roles/with-permissions
 * Create a new role and Assign Permissions
 * Required Permission: roles.create
 */
router.post(
  '/roles/with-permissions',
  rateLimiter.generalLimiter,
  roleValidators.createRoleWithPermissionsValidatorSimple,
  // authenticate,
  // authorize(['create_role', 'assign_permissions']),
  roleController.createRoleWithPermissions
);

/**
 * GET /api/rbac/roles
 * Get all roles with filtering and pagination
 * Required Permission: roles.view
 * Query: page, pageSize, search, isActive, sortBy, sortOrder
 */
router.get(
  '/roles',
  roleValidators.roleQueryValidator,
  roleController.getAllRoles
);

/**
 * GET /api/rbac/roles/stats/overview
 * Get role statistics
 * Note: Must be before /:id to prevent 'stats' being treated as ID
 * Required Permission: roles.view
 */
router.get(
  '/roles/stats/overview',
  roleController.getRoleStatistics
);

/**
 * GET /api/rbac/roles/:id
 * Get a specific role by ID with optional includes
 * Required Permission: roles.view
 * Query: includePermissions, includeUsers, includeHierarchy
 */
router.get(
  '/roles/:id',
  roleValidators.roleIdValidator,
  roleController.getRoleById
);

/**
 * PUT /api/rbac/roles/:id
 * Update an existing role
 * Required Permission: roles.edit
 */
router.put(
  '/roles/:id',
  roleValidators.roleIdValidator,
  roleValidators.updateRoleValidator,
  roleController.updateRole
);

/**
 * DELETE /api/rbac/roles/:id
 * Delete a role (soft delete)
 * Required Permission: roles.delete
 */
router.delete(
  '/roles/:id',
  roleValidators.roleIdValidator,
  roleController.deleteRole
);
console.log('==============🔻 UN COMMENT BELOW CHECK once Permission routes implemented 🔻===================');

/**
 * GET /api/rbac/roles/:id/permissions
 * Get all permissions assigned to a role
 * Required Permission: roles.view
 * Query: includeInherited, groupByModule
 */
// router.get(
//   '/roles/:id/permissions',
//   roleValidators.roleIdValidator,
//   roleController.getRolePermissions
// );

/**
 * POST /api/rbac/roles/:id/permissions
 * Assign permissions to a role (bulk)
 * Required Permission: roles.manage-permissions
 * Body: { permissionIds: [] }
 */
// router.post(
//     '/roles/:id/permissions',
//     roleValidators.roleIdValidator,
//     roleValidators.assignPermissionsValidator,
//     roleController.assignPermissions
// );

/**
 * DELETE /api/rbac/roles/:id/permissions
 * Remove permissions from a role (bulk)
 * Required Permission: roles.manage-permissions
 * Body: { permissionIds: [] }
 */
// router.delete(
//     '/roles/:id/permissions',
//     roleValidators.roleIdValidator,
//     roleValidators.removePermissionsValidator,
//     roleController.removePermissions
// );
console.log('==============🔼 UN COMMENT BELOW CHECK once Permission routes implemented 🔼===================');

/**
 * GET /api/rbac/roles/:id/hierarchy
 * Get role hierarchy (parent/child relationships)
 * Required Permission: roles.view
 * Query: includePermissions, maxDepth
 */

router.get(
  '/roles/:id/hierarchy',
  roleValidators.roleIdValidator,
  roleController.getRoleHierarchy
);

/**
 * POST /api/rbac/roles/:id/duplicate
 * Duplicate a role with all permissions
 * Required Permission: roles.create
 * Body: { name, code }
 */
router.post(
  '/roles/:id/duplicate',
  roleValidators.roleIdValidator,
  roleValidators.duplicateRoleValidator,
  roleController.duplicateRole
);

/**
 * POST /api/rbac/roles/bulk/create
 * Create multiple roles at once
 * Required Permission: roles.create
 * Body: { roles: Array }
 */
router.post(
  '/roles/bulk/create',
  roleValidators.bulkCreateRolesValidator,
  roleController.bulkCreateRoles
);

// ============================================================================
// PERMISSION MANAGEMENT ROUTES
// ============================================================================

/**
 * POST /api/rbac/permissions
 * Create a new permission
 * Required Permission: permissions.create
 */
router.post(
  '/permissions',
  rateLimiter.generalLimiter,
  permissionValidators.createPermissionValidator,
  permissionController.createPermission
);

/**
 * GET /api/rbac/permissions
 * Get all permissions with filtering and pagination
 * Required Permission: permissions.view
 * Query: page, pageSize, search, module, accessLevel, sortBy, sortOrder
 */
router.get(
  '/permissions',
  permissionValidators.permissionQueryValidator,
  permissionController.getAllPermissions
);

/**
 * GET /api/rbac/permissions/stats/overview
 * Get permission statistics
 * Note: Must be before /:id to prevent 'stats' being treated as ID
 * Required Permission: permissions.view
 */
router.get(
  '/permissions/stats/overview',
  permissionController.getPermissionStatistics
);

/**
 * GET /api/rbac/permissions/modules/list
 * Get list of available modules
 * Note: Must be before /:id to prevent 'modules' being treated as ID
 * Required Permission: permissions.view
 */
router.get(
  '/permissions/modules/list',
  permissionController.getAvailableModules
);

/**
 * GET /api/rbac/permissions/:id
 * Get a specific permission by ID
 * Required Permission: permissions.view
 * Query: includeRoles
 */
router.get(
  '/permissions/:id',
  permissionValidators.permissionIdValidator,
  permissionController.getPermissionById
);

/**
 * PUT /api/rbac/permissions/:id
 * Update a permission
 * Required Permission: permissions.edit
 */
router.put(
  '/permissions/:id',
  permissionValidators.permissionIdValidator,
  permissionValidators.updatePermissionValidator,
  permissionController.updatePermission
);

/**
 * DELETE /api/rbac/permissions/:id
 * Delete a permission (soft delete)
 * Required Permission: permissions.delete
 */
router.delete(
  '/permissions/:id',
  permissionValidators.permissionIdValidator,
  permissionController.deletePermission
);

/**
 * GET /api/rbac/permissions/module/:module
 * Get all permissions for a specific module
 * Required Permission: permissions.view
 * Query: includeInactive, groupByAction
 */
router.get(
  '/permissions/module/:module',
  permissionValidators.moduleParamValidator,
  permissionController.getPermissionsByModule
);

/**
 * POST /api/rbac/permissions/module/:module
 * Create multiple permissions for a module
 * Required Permission: permissions.create
 * Body: { actions: [], description, accessLevel }
 */
router.post(
  '/permissions/module/:module',
  permissionValidators.moduleParamValidator,
  permissionValidators.createModulePermissionsValidator,
  permissionController.createModulePermissions
);

/**
 * GET /api/rbac/permissions/check/:userId/:permission
 * Check if user has a specific permission
 * Public endpoint (no permission check needed)
 */
router.get(
  '/permissions/check/:userId/:permission',
  employeeRoleValidators.checkPermissionValidator,
  permissionController.checkUserPermission
);

/**
 * POST /api/rbac/permissions/bulk/create
 * Create multiple permissions at once
 * Required Permission: permissions.create
 * Body: { permissions: Array }
 */
router.post(
  '/permissions/bulk/create',
  permissionValidators.bulkCreatePermissionsValidator,
  permissionController.bulkCreatePermissions
);

// ============================================================================
// USER-ROLE ASSIGNMENT ROUTES
// ============================================================================

/**
 * POST /api/rbac/employee-roles/assign
 * Assign a role to a user
 * Required Permission: employee-roles.manage
 * Body: { userId, roleId, isPrimary?, expiresAt?, context?, reason? }
 */
router.post( //✅
  '/employee-roles/assign',
  rateLimiter.generalLimiter,
  employeeRoleValidators.assignRoleValidator,
  employeeRoleController.assignRole
);

/**
 * POST /api/rbac/employee-roles/revoke
 * Revoke a role from a user
 * Required Permission: employee-roles.manage
 * Body: { userId, roleId, reason? }
 */
router.post(  //✅
  '/employee-roles/revoke',
  employeeRoleValidators.revokeRoleValidator,
  employeeRoleController.revokeRole
);

/**
 * GET /api/rbac/employee-roles/user/:employeePK
 * Get all roles assigned to a user
 * Required Permission: employee-roles.view (own) or admin
 * Query: includeInactive, includeExpired, includePermissions
 */
router.get(
  '/employee-roles/user/:employeePK', //✅
  employeeRoleValidators.userIdValidator,
  employeeRoleValidators.userRolesQueryValidator,
  employeeRoleController.getUserRoles
);

/**
 * GET /api/rbac/employee-roles/role/:roleId
 * Get all users assigned to a role
 * Required Permission: employee-roles.view
 * Query: includeInactive, includeExpired, page, limit, search
 */
router.get(
  '/employee-roles/role/:roleId', //✅
  roleValidators.roleIdValidator,
  employeeRoleValidators.roleUsersQueryValidator,
  employeeRoleController.getRoleUsers
);

/**
 * GET /api/rbac/employee-roles/check/:userId/:roleId
 * Check if user has a specific role
 * Public endpoint
 */
router.get(
  '/employee-roles/check/:userId/:roleId', //✅
  employeeRoleValidators.userRoleIdValidator,
  employeeRoleController.checkUserRole
);

/**
 * GET /api/rbac/employee-roles/primary/:userId
 * Get user's primary role
 * Public endpoint
 */
router.get(
  '/employee-roles/primary/:userId', //✅
  employeeRoleValidators.userIdValidator,
  employeeRoleController.getUserPrimaryRole
);

/**
 * PUT /api/rbac/employee-roles/primary
 * Set user's primary role
 * Required Permission: employee-roles.manage
 * Body: { userId, roleId }
 * Description: In order to make the role Primary the role has to be Already Assigned
 */
router.put(
  '/employee-roles/primary', //✅
  employeeRoleValidators.setPrimaryRoleValidator,
  employeeRoleController.setPrimaryRole
);

/**
 * GET /api/rbac/employee-roles/permissions/:userId
 * Get all permissions for a user (from all roles)
 * Public endpoint
 * Query: groupByModule, includeRoleInfo

 */
router.get(
  '/employee-roles/permissions/:userId', //✅
  employeeRoleValidators.userIdValidator,
  employeeRoleValidators.userPermissionsQueryValidator,
  employeeRoleController.getUserPermissions
);

/**
 * POST /api/rbac/employee-roles/transfer
 * Transfer all roles from one user to another
 * Required Permission: employee-roles.manage
 * Body: { fromUserId, toUserId }
 */
router.post(
  '/employee-roles/transfer', //✅
  employeeRoleValidators.transferRolesValidator,
  employeeRoleController.transferUserRoles
);

/**
 * POST /api/rbac/employee-roles/bulk-assign
 * Assign roles to multiple users at once
 * Required Permission: employee-roles.manage
 * Body: { assignments: Array<{ userId, roleId }> }
 */
// router.post(
//   '/employee-roles/bulk-assign',
//   employeeRoleValidators.bulkAssignRolesValidator,
//   employeeRoleController.bulkAssignRoles
// );

/**
 * GET /api/rbac/employee-roles/stats/overview
 * Get overall user-role statistics
 * Note: Must be before /:userId to prevent 'stats' being treated as ID
 * Required Permission: employee-roles.view (admin only)
 */
router.get(
  '/employee-roles/stats/overview', //✅
  employeeRoleController.getUserRoleStatistics
);

/**
 * GET /api/rbac/employee-roles/stats/:userId
 * Get user-role statistics for a specific user
 * Required Permission: employee-roles.view (own) or admin
 */
router.get(
  '/employee-roles/stats/:userId', //✅
  employeeRoleValidators.userIdValidator,
  employeeRoleController.getUserRoleStatistics
);

// ============================================================================
// ROLE-PERMISSION ASSIGNMENT ROUTES
// ============================================================================

/**
 * @route   POST /api/roles/:roleId/permissions
 * @desc    Assign permissions to a role
 * @access  Private - Admin only
 */
router.post(
  '/roles/:roleId/permissions',
  // checkPermission('roles.assign_permissions'),
  roleValidators.roleIdValidator,
  rolePermissionValidators.rolePermissionAssignValidator,
  // validate,
  rolePermissionController.assignPermissions
);

/**
 * @route   DELETE /api/roles/:roleId/permissions
 * @desc    Remove permissions from a role
 * @access  Private - Admin only
 */
router.delete(
  '/roles/:roleId/permissions',
  // checkPermission('roles.remove_permissions'),
  roleValidators.roleIdValidator,
  rolePermissionValidators.rolePermissionRemoveValidator,
  // validate,
  rolePermissionController.removePermissions
);

/**
 * @route   PATCH /api/rbac/roles/:id/permissions
 * @desc    Update role permissions (add and/or remove)
 * @access  Private (Requires: manage_permissions)
 * @body    {
 *            add: number[] (optional) - Permission IDs to add
 *            remove: number[] (optional) - Permission IDs to remove
 *          }
 */
router.patch(
  '/roles/:id/permissions',
  rolePermissionValidators.updateRolePermissionsValidator,
  rolePermissionController.updateRolePermissions
);

/**
 * @route   GET /api/roles/:roleId/permissions
 * @desc    Get all permissions for a role
 * @access  Private
 */
router.get(
  '/roles/:roleId/permissions',
  // checkPermission('roles.view_permissions'),
  roleValidators.roleIdValidator,
  rolePermissionValidators.rolePermissionQueryValidator,
  // validate,
  rolePermissionController.getRolePermissions
);

/**
 * @route   GET /api/roles/:roleId/permissions/effective
 * @desc    Get effective permissions for a role (including inherited)
 * @access  Private
 */
router.get(
  '/roles/:roleId/permissions/effective',
  // checkPermission('roles.view_permissions'),
  roleValidators.roleIdValidator,
  rolePermissionValidators.rolePermissionQueryValidator,
  // validate,
  rolePermissionController.getEffectiveRolePermissions
);

/**
 * @route   POST /api/roles/:roleId/permissions/sync-inherited
 * @desc    Sync inherited permissions for a role from parent roles
 * @access  Private - Admin only
 */
router.post(
  '/roles/:roleId/permissions/sync-inherited',
  // checkPermission('roles.manage_inheritance'),
  roleValidators.roleIdValidator,
  // validate,
  rolePermissionController.syncInheritedPermissions
);

/**
 * @route   POST /api/roles/:roleId/permissions/bulk
 * @desc    Bulk assign permissions to a role
 * @access  Private - Admin only
 */
router.post(
  '/roles/:roleId/permissions/bulk',
  // checkPermission('roles.bulk_assign_permissions'),
  roleValidators.roleIdValidator,
  rolePermissionValidators.bulkRolePermissionAssignValidator,
  // validate,
  rolePermissionController.bulkAssignPermissions
);

/**
 * @route   GET /api/roles/:roleId/permissions/:permissionId/check
 * @desc    Check if role has specific permission
 * @access  Private
 */
router.get(
  '/roles/:roleId/permissions/:permissionId/check',
  rolePermissionValidators.checkRolePermissionValidator,
  // validate,
  rolePermissionController.checkRolePermission
);

/**
 * @route   GET /api/permissions/:permissionId/roles
 * @desc    Get all roles that have a specific permission
 * @access  Private
 */
router.get(
  '/permissions/:permissionId/roles',
  // checkPermission('permissions.view_roles'),
  permissionValidators.permissionIdValidator,
  rolePermissionValidators.rolePermissionQueryValidator,
  // validate,
  rolePermissionController.getPermissionRoles
);

/**
 * @route   GET /api/role-permissions/stats
 * @desc    Get role-permission assignment statistics
 * @access  Private - Admin only
 */
router.get(
  '/role-permissions/stats',
  // checkPermission('system.view_statistics'),
  rolePermissionController.getRolePermissionStatistics
);

// ============================================================================
// ERROR HANDLING
// ============================================================================

/**
 * 404 handler for RBAC routes
 */
router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `RBAC route not found: ${req.method} ${req.path}`,
    status: 404
  });
});

module.exports = router;
