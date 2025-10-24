/**
 * File: src/services/rbac/rolePermissionService.js
 * Role Permission Service - MySQL2 Business Logic
 *
 * This file handles all role-permission assignment business logic including
 * permission assignments to roles, inheritance, and access management.
 *
 * For beginners:
 * - This service manages the many-to-many relationship between roles and permissions
 * - Roles can have multiple permissions, and permissions can be assigned to multiple roles
 * - Supports permission inheritance from parent roles
 * - Uses functional programming approach
 * - Integrates with Yup validation and MySQL2 models
 */

const { RoleModel, PermissionModel, RolePermissionModel } = require('../../models');
const { executeTransaction } = require('../../models/database');
const { rbac: rbacSchemas } = require('../../schemas');
const { isEmpty } = require('lodash');

/**
 * Assign permissions to role
 *
 * @param {number} roleId - Role ID
 * @param {Array} permissionIds - Array of permission IDs
 * @param {number} assignedBy - ID of user making the assignment
 * @returns {Promise<Object>} Permission assignment result
 */
const assignPermissionsToRole = async (roleId, permissionIds, assignedBy) => {
  try {
    // Validate input using Yup
    const validatedData = await rbacSchemas.rolePermission.rolePermissionAssignSchema.validate({
      roleId,
      permissionIds
    }, {
      stripUnknown: true,
      abortEarly: false
    });

    // Check if role exists
    const role = await RoleModel.findById(validatedData.roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Verify all permissions exist
    const permissionChecks = await Promise.all(
      validatedData.permissionIds.map(id => PermissionModel.findById(id))
    );

    const invalidPermissions = permissionChecks
      .map((perm, index) => !perm ? validatedData.permissionIds[index] : null)
      .filter(id => id !== null);

    if (invalidPermissions.length > 0) {
      return {
        success: false,
        message: `Invalid permission IDs: ${invalidPermissions.join(', ')}`
      };
    }

    // Assign permissions
    const results = {
      assigned: [],
      skipped: [],
      failed: []
    };

    for (const permissionId of validatedData.permissionIds) {
      try {
        // Check if already assigned
        const existing = await RolePermissionModel.findByRoleAndPermission(validatedData.roleId, permissionId);

        if (existing && existing.isActive) {
          results.skipped.push({
            permissionId,
            reason: 'Already assigned'
          });
          continue;
        }

        // Assign permission
        const assignment = await RolePermissionModel.assignPermission({
          roleId: validatedData.roleId,
          permissionId,
          grantedBy: assignedBy
        });

        results.assigned.push({
          permissionId,
          assignmentId: assignment.id
        });

      } catch (error) {
        results.failed.push({
          permissionId,
          error: error.message
        });
      }
    }

    return {
      success: true,
      message: `Assigned ${results.assigned.length} permissions, skipped ${results.skipped.length}, failed ${results.failed.length}`,
      data: {
        roleId: validatedData.roleId,
        assigned: results.assigned,
        skipped: results.skipped,
        failed: results.failed,
        summary: {
          total: validatedData.permissionIds.length,
          assignedCount: results.assigned.length,
          skippedCount: results.skipped.length,
          failedCount: results.failed.length
        }
      }
    };

  } catch (error) {
    console.error('Error in assignPermissionsToRole:', error);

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
      message: 'Permission assignment failed',
      error: error.message
    };
  }
};

/**
 * Remove permissions from role
 *
 * @param {number} roleId - Role ID
 * @param {Array} permissionIds - Array of permission IDs to remove
 * @param {number} removedBy - ID of user removing the permissions
 * @returns {Promise<Object>} Permission removal result
 */
const removePermissionsFromRole = async (roleId, permissionIds, removedBy) => {
  try {
    // Validate input using Yup
    const validatedData = await rbacSchemas.rolePermission.rolePermissionRemoveSchema.validate({
      roleId,
      permissionIds
    }, {
      stripUnknown: true,
      abortEarly: false
    });

    // Check if role exists
    const role = await RoleModel.findById(validatedData.roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Remove permissions
    const results = {
      removed: [],
      notFound: [],
      failed: []
    };

    for (const permissionId of validatedData.permissionIds) {
      try {
        // Check if assignment exists
        const existing = await RolePermissionModel.findByRoleAndPermission(validatedData.roleId, permissionId);

        if (!existing || !existing.isActive) {
          results.notFound.push({
            permissionId,
            reason: 'Not assigned or already inactive'
          });
          continue;
        }

        // Revoke permission
        const revoked = await RolePermissionModel.revokePermission(
          validatedData.roleId,
          permissionId,
          {
            revokedBy: removedBy,
            revocationReason: 'manual_removal'
          }
        );

        if (revoked) {
          results.removed.push({
            permissionId,
            revokedAt: new Date()
          });
        } else {
          results.failed.push({
            permissionId,
            error: 'Revocation failed'
          });
        }

      } catch (error) {
        results.failed.push({
          permissionId,
          error: error.message
        });
      }
    }

    return {
      success: true,
      message: `Removed ${results.removed.length} permissions, ${results.notFound.length} not found, ${results.failed.length} failed`,
      data: {
        roleId: validatedData.roleId,
        removed: results.removed,
        notFound: results.notFound,
        failed: results.failed,
        summary: {
          total: validatedData.permissionIds.length,
          removedCount: results.removed.length,
          notFoundCount: results.notFound.length,
          failedCount: results.failed.length
        }
      }
    };

  } catch (error) {
    console.error('Error in removePermissionsFromRole:', error);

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
      message: 'Permission removal failed',
      error: error.message
    };
  }
};

/**
 * Update role permissions (add and/or remove)
 * Handles adding new permissions and removing existing ones atomically
 *
 * @param {number} roleId - Role ID
 * @param {Object} permissionUpdates - Permission changes
 * @param {Array<number>} permissionUpdates.add - Permission IDs to add
 * @param {Array<number>} permissionUpdates.remove - Permission IDs to remove
 * @param {number} updatedBy - ID of user making changes
 * @returns {Promise<Object>} Update result with summary
 */
const updateRolePermissions = async (roleId, permissionUpdates, updatedBy) => {
  // const { executeTransaction } = require('../database');

  try {
    // Step 1: Validate input
    const { add = [], remove = [] } = permissionUpdates;

    // Ensure at least one operation is requested
    if (add.length === 0 && remove.length === 0) {
      return {
        success: false,
        message: 'No permission changes specified. Provide permissions to add or remove.'
      };
    }

    // Check for overlapping IDs
    const addSet = new Set(add);
    const removeSet = new Set(remove);
    const overlap = add.filter(id => removeSet.has(id));

    if (overlap.length > 0) {
      return {
        success: false,
        message: `Cannot add and remove the same permissions: ${overlap.join(', ')}`,
        field: 'permissions'
      };
    }

    // Step 2: Verify role exists
    const role = await RoleModel.findById(roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Check if role is system role (optional protection)
    if (role.isSystemRole) {
      return {
        success: false,
        message: 'Cannot modify permissions of system roles'
      };
    }

    // Step 3: Validate all permission IDs exist and are active
    const allPermissionIds = [...add, ...remove];
    const invalidPermissions = [];

    for (const permissionId of allPermissionIds) {
      const permission = await PermissionModel.findById(permissionId);
      if (!permission || !permission.data) {
        invalidPermissions.push(permissionId);
      }
    }

    if (invalidPermissions.length > 0) {
      return {
        success: false,
        message: `Invalid permission IDs: ${invalidPermissions.join(', ')}`,
        field: 'permissions'
      };
    }

    // Step 4: Execute transaction
    const results = {
      added: [],
      removed: [],
      skipped: {
        alreadyAssigned: [],
        notAssigned: [],
        inherited: []
      },
      errors: []
    };

    await executeTransaction(async (connection) => {
      // Process REMOVALS first
      if (remove.length > 0) {
        for (const permissionId of remove) {
          try {
            // Check if permission is assigned
            const assignment = await RolePermissionModel.findByRoleAndPermission(
              roleId,
              permissionId
            );

            if (!assignment) {
              results.skipped.notAssigned.push(permissionId);
              continue;
            }

            if (!assignment.isActive) {
              results.skipped.notAssigned.push(permissionId);
              continue;
            }

            // Don't remove inherited permissions (they come from parent roles)
            if (assignment.isInherited) {
              results.skipped.inherited.push(permissionId);
              continue;
            }

            // Revoke the permission
            const revoked = await RolePermissionModel.revokePermission(
              roleId,
              permissionId,
              {
                revokedBy: updatedBy,
                revocationReason: 'manual_update'
              }
            );

            if (revoked) {
              results.removed.push({
                permissionId,
                revokedAt: new Date()
              });
            }

          } catch (error) {
            results.errors.push({
              permissionId,
              operation: 'remove',
              error: error.message
            });
          }
        }
      }

      // Process ADDITIONS
      if (add.length > 0) {
        for (const permissionId of add) {
          try {
            // Check if already assigned
            const existing = await RolePermissionModel.findByRoleAndPermission(
              roleId,
              permissionId
            );

            if (existing && existing.isActive) {
              results.skipped.alreadyAssigned.push(permissionId);
              continue;
            }

            // Assign the permission
            await RolePermissionModel.assignPermission({
              roleId,
              permissionId,
              grantedBy: updatedBy,
              conditions: null,
              expiresAt: null,
              isInherited: false,
              inheritedFromRoleId: null
            });

            results.added.push({
              permissionId,
              grantedAt: new Date()
            });

          } catch (error) {
            results.errors.push({
              permissionId,
              operation: 'add',
              error: error.message
            });
          }
        }
      }
    });

    // Step 5: Get updated role permissions
    const updatedPermissions = await RolePermissionModel.getRolePermissions(roleId, {
      includeInactive: false,
      includeExpired: false,
      includeInherited: true
    });

    // Step 6: Format response
    const summary = {
      totalRequested: add.length + remove.length,
      addRequested: add.length,
      removeRequested: remove.length,
      addedCount: results.added.length,
      removedCount: results.removed.length,
      skippedCount:
        results.skipped.alreadyAssigned.length +
        results.skipped.notAssigned.length +
        results.skipped.inherited.length,
      errorCount: results.errors.length,
      currentPermissionsCount: updatedPermissions.length
    };

    console.log(
      `✅ Updated permissions for role ${roleId}: ` +
      `+${results.added.length} added, -${results.removed.length} removed, ` +
      `${summary.skippedCount} skipped, ${results.errors.length} errors`
    );

    return {
      success: true,
      message: `Permissions updated: ${results.added.length} added, ${results.removed.length} removed`,
      data: {
        roleId,
        roleName: role.name,
        changes: {
          added: results.added,
          removed: results.removed,
          skipped: results.skipped,
          errors: results.errors
        },
        summary,
        currentPermissions: updatedPermissions.map(p => ({
          id: p.permissionId,
          name: p.permissionName,
          module: p.module,
          action: p.action,
          isInherited: p.isInherited
        })),
        updatedBy,
        updatedAt: new Date()
      }
    };

  } catch (error) {
    console.error('❌ Error updating role permissions:', error);

    return {
      success: false,
      message: 'Failed to update role permissions',
      error: error.message
    };
  }
};
/**
 * Get role's permissions with details
 *
 * @param {number} roleId - Role ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Role permissions result
 */
const getRolePermissions = async (roleId, options = {}) => {
  try {
    const {
      includeInactive = false,
      includeExpired = false,
      includeInherited = true,
      groupByModule = false
    } = options;

    // Check if role exists
    const role = await RoleModel.findById(roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Get role permissions
    const permissions = await RolePermissionModel.getRolePermissions(roleId, {
      includeInactive,
      includeExpired,
      includeInherited,
      sortBy: 'permission_module',
      sortOrder: 'ASC'
    });

    let formattedPermissions = permissions;

    // Group by module if requested
    if (groupByModule && permissions.length > 0) {
      const grouped = permissions.reduce((acc, perm) => {
        const module = perm.module || 'ungrouped';
        if (!acc[module]) {
          acc[module] = [];
        }
        acc[module].push(perm);
        return acc;
      }, {});

      formattedPermissions = grouped;
    }

    return {
      success: true,
      message: 'Role permissions retrieved successfully',
      data: {
        roleId,
        roleName: role.name,
        roleDisplayName: role.displayName,
        totalPermissions: Array.isArray(permissions) ? permissions.length : Object.values(formattedPermissions).flat().length,
        permissions: formattedPermissions,
        directPermissions: permissions.filter(p => !p.isInherited).length,
        inheritedPermissions: permissions.filter(p => p.isInherited).length
      }
    };

  } catch (error) {
    console.error('Error in getRolePermissions:', error);
    return {
      success: false,
      message: 'Failed to retrieve role permissions',
      error: error.message
    };
  }
};

/**
 * Get effective permissions for a role (including inherited)
 *
 * @param {number} roleId - Role ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Effective permissions result
 */
const getEffectiveRolePermissions = async (roleId, options = {}) => {
  try {
    const {
      includeExpired = false,
      groupByModule = false
    } = options;

    // Check if role exists
    const role = await RoleModel.findById(roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Get effective permissions (includes inheritance)
    const effectivePermissions = await RolePermissionModel.getEffectiveRolePermissions(roleId, {
      includeExpired
    });

    let formattedPermissions = effectivePermissions;

    // Group by module if requested
    if (groupByModule && effectivePermissions.length > 0) {
      const grouped = effectivePermissions.reduce((acc, perm) => {
        const module = perm.module || 'ungrouped';
        if (!acc[module]) {
          acc[module] = [];
        }
        acc[module].push(perm);
        return acc;
      }, {});

      formattedPermissions = grouped;
    }

    // Calculate inheritance levels
    const directCount = effectivePermissions.filter(p => p.isDirect).length;
    const inheritedCount = effectivePermissions.filter(p => !p.isDirect).length;
    const uniqueModules = [...new Set(effectivePermissions.map(p => p.module))];

    return {
      success: true,
      message: 'Effective role permissions retrieved successfully',
      data: {
        roleId,
        roleName: role.name,
        roleDisplayName: role.displayName,
        totalPermissions: effectivePermissions.length,
        directPermissions: directCount,
        inheritedPermissions: inheritedCount,
        modules: uniqueModules,
        permissions: formattedPermissions
      }
    };

  } catch (error) {
    console.error('Error in getEffectiveRolePermissions:', error);
    return {
      success: false,
      message: 'Failed to retrieve effective permissions',
      error: error.message
    };
  }
};

/**
 * Get roles that have a specific permission
 *
 * @param {number} permissionId - Permission ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Permission roles result
 */
const getPermissionRoles = async (permissionId, options = {}) => {
  try {
    const {
      includeInactive = false,
      includeExpired = false,
      page = 1,
      limit = 50
    } = options;

    // Check if permission exists
    const permission = await PermissionModel.findById(permissionId);
    if (!permission || isEmpty(permission.data)) {
      return {
        success: false,
        message: 'Permission not found'
      };
    }

    // Get roles
    const roles = await RolePermissionModel.getPermissionRoles(permissionId, {
      includeInactive,
      includeExpired,
      sortBy: 'role_name',
      sortOrder: 'ASC'
    });

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedRoles = roles.slice(startIndex, endIndex);

    return {
      success: true,
      message: 'Permission roles retrieved successfully',
      data: {
        permissionId,
        permissionName: permission.data.name,
        permissionDisplayName: permission.data.displayName,
        totalRoles: roles.length,
        roles: paginatedRoles,
        pagination: {
          currentPage: page,
          pageSize: limit,
          totalPages: Math.ceil(roles.length / limit),
          totalRecords: roles.length
        }
      }
    };

  } catch (error) {
    console.error('Error in getPermissionRoles:', error);
    return {
      success: false,
      message: 'Failed to retrieve permission roles',
      error: error.message
    };
  }
};

/**
 * Check if role has specific permission
 *
 * @param {number} roleId - Role ID
 * @param {number} permissionId - Permission ID
 * @returns {Promise<Object>} Permission check result
 */
const checkRoleHasPermission = async (roleId, permissionId) => {
  try {
    // Check if role exists
    const role = await RoleModel.findById(roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Check if permission exists
    const permission = await PermissionModel.findById(permissionId);
    if (!permission || isEmpty(permission.data)) {
      return {
        success: false,
        message: 'Permission not found'
      };
    }

    // Check assignment
    const assignment = await RolePermissionModel.findByRoleAndPermission(roleId, permissionId);

    const hasPermission = assignment && assignment.isActive &&
            (!assignment.expiresAt || new Date(assignment.expiresAt) > new Date());

    return {
      success: true,
      message: 'Permission check completed',
      data: {
        roleId,
        roleName: role.name,
        permissionId,
        permissionName: permission.data.name,
        hasPermission,
        isInherited: assignment ? assignment.isInherited : false,
        assignmentDetails: assignment ? {
          grantedAt: assignment.grantedAt,
          expiresAt: assignment.expiresAt,
          conditions: assignment.conditions
        } : null
      }
    };

  } catch (error) {
    console.error('Error in checkRoleHasPermission:', error);
    return {
      success: false,
      message: 'Permission check failed',
      error: error.message
    };
  }
};

/**
 * Sync inherited permissions for a role
 *
 * @param {number} roleId - Role ID
 * @returns {Promise<Object>} Sync result
 */
const syncInheritedPermissions = async (roleId) => {
  try {
    // Check if role exists
    const role = await RoleModel.findById(roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Sync inherited permissions
    const syncResults = await RolePermissionModel.syncInheritedPermissions(roleId);

    return {
      success: true,
      message: `Inherited permissions synchronized: ${syncResults.added} added, ${syncResults.removed} removed`,
      data: {
        roleId,
        roleName: role.name,
        ...syncResults,
        syncedAt: new Date()
      }
    };

  } catch (error) {
    console.error('Error in syncInheritedPermissions:', error);
    return {
      success: false,
      message: 'Failed to sync inherited permissions',
      error: error.message
    };
  }
};

/**
 * Bulk assign permissions to role
 *
 * @param {number} roleId - Role ID
 * @param {Array} permissionIds - Array of permission IDs
 * @param {Object} assignmentData - Common assignment data
 * @returns {Promise<Object>} Bulk assignment result
 */
const bulkAssignPermissions = async (roleId, permissionIds, assignmentData = {}) => {
  try {
    // Validate input using Yup
    const validatedData = await rbacSchemas.rolePermission.rolePermissionBulkAssignSchema.validate({
      roleId,
      permissionIds,
      ...assignmentData
    }, {
      stripUnknown: true,
      abortEarly: false
    });

    // Check if role exists
    const role = await RoleModel.findById(validatedData.roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Bulk assign permissions
    const results = await RolePermissionModel.bulkAssignPermissions(
      validatedData.roleId,
      validatedData.permissionIds,
      {
        grantedBy: validatedData.grantedBy,
        conditions: validatedData.conditions,
        expiresAt: validatedData.expiresAt
      }
    );

    return {
      success: true,
      message: `Bulk assignment completed: ${results.assigned} assigned, ${results.skipped} skipped, ${results.errors.length} errors`,
      data: {
        roleId: validatedData.roleId,
        roleName: role.name,
        ...results,
        assignedAt: new Date()
      }
    };

  } catch (error) {
    console.error('Error in bulkAssignPermissions:', error);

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
      message: 'Bulk permission assignment failed',
      error: error.message
    };
  }
};

/**
 * Get role-permission assignment statistics
 *
 * @returns {Promise<Object>} Statistics result
 */
const getRolePermissionStatistics = async () => {
  try {
    const stats = await RolePermissionModel.getStatistics();

    return {
      success: true,
      message: 'Role-permission statistics retrieved successfully',
      data: {
        ...stats,
        retrievedAt: new Date()
      }
    };

  } catch (error) {
    console.error('Error in getRolePermissionStatistics:', error);
    return {
      success: false,
      message: 'Failed to retrieve statistics',
      error: error.message
    };
  }
};

/**
 * Cleanup expired role-permission assignments
 *
 * @param {number} olderThanHours - Remove assignments older than X hours
 * @returns {Promise<Object>} Cleanup result
 */
const cleanupExpiredAssignments = async (olderThanHours = 24) => {
  try {
    const cleanedCount = await RolePermissionModel.cleanupExpiredAssignments(olderThanHours);

    return {
      success: true,
      message: `Cleaned up ${cleanedCount} expired assignments`,
      data: {
        cleanedCount,
        olderThanHours,
        cleanedAt: new Date()
      }
    };

  } catch (error) {
    console.error('Error in cleanupExpiredAssignments:', error);
    return {
      success: false,
      message: 'Failed to cleanup expired assignments',
      error: error.message
    };
  }
};

module.exports = {
  assignPermissionsToRole,
  removePermissionsFromRole,
  getRolePermissions,
  getEffectiveRolePermissions,
  getPermissionRoles,
  checkRoleHasPermission,
  syncInheritedPermissions,
  bulkAssignPermissions,
  getRolePermissionStatistics,
  cleanupExpiredAssignments,
  updateRolePermissions
};
