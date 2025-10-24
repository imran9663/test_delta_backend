/**
 * File: src/services/rbac/roleService.js
 * Role Service - MySQL2 Business Logic
 *
 * This file handles all role management business logic including
 * role creation, updates, assignments, and hierarchy management.
 *
 * For beginners:
 * - Roles define what users can do in the system
 * - This service manages role CRUD operations and relationships
 * - Uses functional programming approach
 * - Integrates with Yup validation and MySQL2 models
 */

const { isEmpty } = require('lodash');
const { RoleModel, RolePermissionModel, PermissionModel, EmployeeRoleModel } = require('../../models');
const { rbac: rbacSchemas } = require('../../schemas');
const { createRoleSchema } = require('../../schemas/rbac/roleSchema');
const { executeTransaction } = require('../../models/database');

/**
 * Create a new role
 *
 * @param {Object} roleData - Role creation data
 * @param {string} createdBy - ID of user creating the role
 * @returns {Promise<Object>} Role creation result
 */
const createRole = async (roleData, createdBy) => {
  try {
    // Validate role data using Yup
    const validatedData = await createRoleSchema.validate(roleData, {
      stripUnknown: true,
      abortEarly: false
    });

    // Check if role name already exists
    const existingRole = await RoleModel.findByName(validatedData.name);
    if (existingRole) {
      return {
        success: false,
        message: 'Role with this name already exists',
        field: 'name'
      };
    }

    // If parent role is specified, verify it exists
    if (validatedData.parentId) {
      const parentRole = await RoleModel.findById(validatedData.parentId);
      if (!parentRole) {
        return {
          success: false,
          message: 'Parent role not found',
          field: 'parentId'
        };
      }
    }

    // Create role
    const newRole = await RoleModel.create({
      ...validatedData,
      createdBy
    });
    if (!newRole.success) {
      return {
        success: false,
        message: 'Failed to create role',
        error: newRole.error
      };
    }

    return {
      success: true,
      message: 'Role created successfully',
      data: newRole.data
    };

  } catch (error) {
    console.error('Error in createRole:', error);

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
      message: 'Role creation failed',
      error: error.message
    };
  }
};

/**
 * Create a new role and assign permissions atomically
 *
 * This function combines role creation and permission assignment using Models.
 * Uses database transactions to ensure data consistency.
 *
 * @param {Object} roleData - Role and permission data
 * @param {string} roleData.name - Role name (required)
 * @param {string} roleData.displayName - Display name (optional)
 * @param {string} roleData.description - Role description (optional)
 * @param {number} roleData.priority - Role priority (optional)
 * @param {boolean} roleData.isActive - Active status (optional, default: true)
 * @param {number|null} roleData.parentId - Parent role ID (optional)
 * @param {Array<number>} roleData.permissions - Array of permission IDs (required, min 1)
 * @param {number} createdBy - ID of user creating the role
 * @returns {Promise<Object>} Role creation with permissions result
 *
 * @example
 * const result = await createRoleWithPermissions({
 *   name: 'Customer Service Manager',
 *   displayName: 'Customer Service Manager',
 *   description: 'Manages customer service team',
 *   priority: 50,
 *   isActive: true,
 *   permissions: [1, 3, 5, 7]
 * }, userId);
 */
const createRoleWithPermissions = async (roleData, createdBy) => {


  try {
    // Step 1: Validate input data using Yup
    const validatedData = await rbacSchemas.role.createRoleWithPermissionsSchema.validate(
      roleData,
      {
        stripUnknown: true,
        abortEarly: false
      }
    );

    // Step 2: Pre-transaction validations using Models

    // Check if role name already exists
    const existingRole = await RoleModel.findByName(validatedData.name);
    if (existingRole) {
      return {
        success: false,
        message: 'Role with this name already exists',
        field: 'name',
        existingRole: {
          id: existingRole.id,
          name: existingRole.name
        }
      };
    }

    // Validate parent role if specified
    if (validatedData.parentId) {
      const parentRole = await RoleModel.findById(validatedData.parentId);

      if (!parentRole) {
        return {
          success: false,
          message: 'Parent role not found',
          field: 'parentId'
        };
      }

      if (!parentRole.isActive) {
        return {
          success: false,
          message: 'Cannot assign an inactive parent role',
          field: 'parentId'
        };
      }

      // Check for circular hierarchy
      const wouldCreateCycle = await RoleModel._wouldCreateCircularHierarchy(
        null,
        validatedData.parentId
      );

      if (wouldCreateCycle) {
        return {
          success: false,
          message: 'Cannot set parent role as it would create a circular hierarchy',
          field: 'parentId'
        };
      }
    }

    // Validate all permissions exist and are active
    const permissionIds = validatedData.permissions;
    const invalidPermissions = [];

    for (const permissionId of permissionIds) {
      const permission = await PermissionModel.findById(permissionId);

      if (!permission || !permission.data || !permission.data.isActive) {
        invalidPermissions.push(permissionId);
      }
    }

    if (invalidPermissions.length > 0) {
      return {
        success: false,
        message: `Invalid or inactive permission IDs found: ${invalidPermissions.join(', ')}`,
        field: 'permissions',
        invalidPermissionIds: invalidPermissions
      };
    }

    // Step 3: Execute transaction
    let newRole = null;
    let assignedPermissionsCount = 0;

    await executeTransaction(async (connection) => {
      // Create the role using Model
      const roleCreateData = {
        name: validatedData.name,
        displayName: validatedData.displayName || validatedData.name,
        description: validatedData.description || null,
        parentRoleId: validatedData.parentId || null,
        priority: validatedData.priority || 100,
        isActive: validatedData.isActive !== undefined ? validatedData.isActive : true,
        isDefault: false, // New roles are never default
        createdBy: createdBy,
        isSystemRole: validatedData.isSystemRole || false
      };

      // Note: RoleModel.create() internally handles validation and insertion
      newRole = await RoleModel.create(roleCreateData);

      if (!newRole || !newRole.success) {
        throw new Error('Failed to create role');
      }

      // Assign permissions using bulk assignment
      // Note: We'll use individual assignments to ensure proper error handling
      for (const permissionId of permissionIds) {
        try {
          await RolePermissionModel.assignPermission({
            roleId: newRole.id,
            permissionId: permissionId,
            grantedBy: createdBy,
            conditions: null,
            expiresAt: null,
            isInherited: false,
            inheritedFromRoleId: null
          });

          assignedPermissionsCount++;

        } catch (permError) {
          // If any permission assignment fails, throw to rollback transaction
          console.error(`Failed to assign permission ${permissionId}:`, permError.message);
          throw new Error(`Failed to assign permission ${permissionId}: ${permError.message}`);
        }
      }
    });

    // Step 4: Fetch complete role with permissions
    // Get the role with full details
    const completeRole = await RoleModel.findById(newRole.id, {
      includeParent: true,
      includeChildren: false
    });

    // Get assigned permissions
    const rolePermissions = await RolePermissionModel.getRolePermissions(newRole.id, {
      includeInactive: false,
      includeExpired: false,
      includeInherited: false,
      sortBy: 'permission_module',
      sortOrder: 'ASC'
    });

    // Format response
    const roleWithPermissions = {
      id: completeRole.id,
      name: completeRole.name,
      displayName: completeRole.displayName,
      description: completeRole.description,
      priority: completeRole.priority,
      isActive: completeRole.isActive,
      isSystemRole: completeRole.isSystemRole,
      isDefault: completeRole.isDefault,
      parentRoleId: completeRole.parentRoleId,
      parentRole: completeRole.parentRole,
      colorCode: completeRole.colorCode,
      icon: completeRole.icon,
      userCount: completeRole.userCount,
      maxUsers: completeRole.maxUsers,
      createdBy: completeRole.createdBy,
      createdAt: completeRole.createdAt,
      updatedAt: completeRole.updatedAt,
      permissionsCount: rolePermissions.length,
      permissions: rolePermissions.map(perm => ({
        id: perm.permissionId,
        name: perm.permissionName,
        displayName: perm.displayName,
        module: perm.module,
        action: perm.action,
        accessLevel: perm.accessLevel,
        scope: perm.scope,
        isInherited: perm.isInherited,
        grantedAt: perm.grantedAt
      }))
    };

    console.log(`✅ Role '${validatedData.name}' created with ${assignedPermissionsCount} permissions by user ${createdBy}`);

    return {
      success: true,
      message: `Role created successfully with ${assignedPermissionsCount} permissions`,
      data: roleWithPermissions
    };

  } catch (error) {
    console.error('❌ Error in createRoleWithPermissions:', error);

    // Handle Yup validation errors
    if (error.name === 'ValidationError') {
      return {
        success: false,
        message: 'Validation failed',
        errors: error.errors,
        field: error.path,
        validationDetails: error.inner?.map(err => ({
          field: err.path,
          message: err.message
        }))
      };
    }

    // Handle specific model errors
    if (error.message) {
      // Check for common error patterns
      if (error.message.includes('already exists')) {
        return {
          success: false,
          message: error.message,
          field: 'name'
        };
      }

      if (error.message.includes('not found')) {
        return {
          success: false,
          message: error.message
        };
      }

      if (error.message.includes('circular')) {
        return {
          success: false,
          message: error.message,
          field: 'parentId'
        };
      }
    }

    return {
      success: false,
      message: 'Role creation with permissions failed',
      error: error.message
    };
  }
};

// ============================================================================
// ALTERNATIVE: Using Bulk Assignment (More Efficient)
// ============================================================================

/**
 * Create role with permissions using bulk assignment
 * More efficient for large numbers of permissions
 */
const createRoleWithPermissionsBulk = async (roleData, createdBy) => {
  const { executeTransaction } = require('../database');

  try {
    // Validate input
    const validatedData = await rbacSchemas.role.createRoleWithPermissionsSchema.validate(
      roleData,
      { stripUnknown: true, abortEarly: false }
    );

    // Pre-transaction validations
    const existingRole = await RoleModel.findByName(validatedData.name);
    if (existingRole) {
      return {
        success: false,
        message: 'Role with this name already exists',
        field: 'name'
      };
    }

    if (validatedData.parentId) {
      const parentRole = await RoleModel.findById(validatedData.parentId);
      if (!parentRole || !parentRole.isActive) {
        return {
          success: false,
          message: 'Parent role not found or inactive',
          field: 'parentId'
        };
      }
    }

    // Validate permissions
    const permissionIds = validatedData.permissions;
    for (const permissionId of permissionIds) {
      const permission = await PermissionModel.findById(permissionId);
      if (!permission || !permission.data || !permission.data.isActive) {
        return {
          success: false,
          message: `Invalid permission ID: ${permissionId}`,
          field: 'permissions'
        };
      }
    }

    // Execute transaction
    let newRole = null;
    let bulkResults = null;

    await executeTransaction(async (connection) => {
      // Create role
      newRole = await RoleModel.create({
        name: validatedData.name,
        displayName: validatedData.displayName || validatedData.name,
        description: validatedData.description || null,
        parentRoleId: validatedData.parentId || null,
        priority: validatedData.priority || 100,
        isActive: validatedData.isActive !== undefined ? validatedData.isActive : true,
        createdBy: createdBy
      });

      if (!newRole || !newRole.success) {
        throw new Error('Failed to create role');
      }

      // Bulk assign permissions
      bulkResults = await RolePermissionModel.bulkAssignPermissions(
        newRole.id,
        permissionIds,
        {
          grantedBy: createdBy,
          conditions: null,
          expiresAt: null
        }
      );

      // Check if any assignments failed
      if (bulkResults.errors && bulkResults.errors.length > 0) {
        throw new Error(`Failed to assign ${bulkResults.errors.length} permissions`);
      }
    });

    // Fetch complete role details
    const completeRole = await RoleModel.findById(newRole.id, {
      includeParent: true
    });

    const rolePermissions = await RolePermissionModel.getRolePermissions(newRole.id, {
      includeInactive: false,
      includeExpired: false
    });

    console.log(`✅ Role '${validatedData.name}' created with ${bulkResults.assigned} permissions (bulk)`);

    return {
      success: true,
      message: `Role created successfully with ${bulkResults.assigned} permissions`,
      data: {
        ...completeRole,
        permissionsCount: rolePermissions.length,
        permissions: rolePermissions
      }
    };

  } catch (error) {
    console.error('❌ Error in createRoleWithPermissionsBulk:', error);

    if (error.name === 'ValidationError') {
      return {
        success: false,
        message: 'Validation failed',
        errors: error.errors
      };
    }

    return {
      success: false,
      message: 'Role creation with permissions failed',
      error: error.message
    };
  }
};


/**
 * Update an existing role
 *
 * @param {string} roleId - Role ID
 * @param {Object} updateData - Role update data
 * @param {string} updatedBy - ID of user updating the role
 * @returns {Promise<Object>} Role update result
 */
const updateRole = async (roleId, updateData, updatedBy) => {
  try {

    // Validate update data using Yup


    // Check if role exists
    const existingRole = await RoleModel.findById(roleId);
    if (!existingRole) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Check if role is system role and prevent certain updates
    if (existingRole.isSystem && (updateData.name || updateData.isSystem === false)) {
      return {
        success: false,
        message: 'Cannot modify name or system status of system roles'
      };
    }

    // If updating name, check for duplicates
    if (updateData.name && updateData.name !== existingRole.name) {
      const duplicateRole = await RoleModel.findByName(updateData.name);
      if (duplicateRole) {
        return {
          success: false,
          message: 'Role with this name already exists',
          field: 'name'
        };
      }
    }

    // If updating parent, verify it exists and prevents circular hierarchy
    if (updateData.parentId) {
      const parentRole = await RoleModel.findById(updateData.parentId);
      if (!parentRole) {
        return {
          success: false,
          message: 'Parent role not found',
          field: 'parentId'
        };
      }

      // Check for circular hierarchy
      const wouldCreateCycle = await RoleModel.wouldCreateCircularHierarchy(roleId, updateData.parentId);
      if (wouldCreateCycle) {
        return {
          success: false,
          message: 'Cannot set parent role as it would create a circular hierarchy',
          field: 'parentId'
        };
      }
    }

    // Update role
    const updateResult = await RoleModel.update(roleId, {
      ...updateData,
      updatedBy
    });

    if (!updateResult.success) {
      return {
        success: false,
        message: 'Failed to update role',
        error: updateResult.error
      };
    }

    return {
      success: true,
      message: 'Role updated successfully',
      data: updateResult.data
    };

  } catch (error) {
    console.error('Error in updateRole:', error);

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
      message: 'Role update failed',
      error: error.message
    };
  }
};

/**
 * Get role by ID with optional details
 *
 * @param {string} roleId - Role ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Role data result
 */
const getRoleById = async (roleId, options = {}) => {
  try {
    const { includePermissions = false, includeUsers = false, includeHierarchy = false } = options;

    const role = await RoleModel.findById(roleId, {
      includePermissions,
      includeUsers,
      includeHierarchy
    });

    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    return {
      success: true,
      message: 'Role retrieved successfully',
      data: role
    };

  } catch (error) {
    console.error('Error in getRoleById:', error);
    return {
      success: false,
      message: 'Failed to retrieve role',
      error: error.message
    };
  }
};

/**
 * Get all roles with filtering and pagination
 *
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Roles list result
 */
const getAllRoles = async (options = {}) => {
  try {
    const {
      page = 1,
      limit = 50,
      search = '',
      includeInactive = false,
      systemOnly = false,
      customOnly = false,
      sortBy = 'priority',
      sortOrder = 'asc'
    } = options;

    const rolesResult = await RoleModel.findAll({
      page,
      limit,
      search,
      includeInactive,
      systemOnly,
      customOnly,
      sortBy,
      sortOrder
    });

    return {
      success: rolesResult.success,
      message: rolesResult.success ? 'Roles retrieved successfully' : rolesResult.message,
      data: rolesResult.data
    };

  } catch (error) {
    console.error('Error in getAllRoles:', error);
    return {
      success: false,
      message: 'Failed to retrieve roles',
      error: error.message
    };
  }
};

/**
 * Delete a role (soft delete)
 *
 * @param {string} roleId - Role ID
 * @param {string} deletedBy - ID of user deleting the role
 * @returns {Promise<Object>} Role deletion result
 */
const deleteRole = async (roleId, deletedBy) => {
  try {
    // Check if role exists
    const existingRole = await RoleModel.findById(roleId);
    if (!existingRole) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Prevent deletion of system roles
    if (existingRole.isSystem) {
      return {
        success: false,
        message: 'Cannot delete system roles'
      };
    }

    // Check if role has active users
    const roleUsers = await EmployeeRoleModel.getRoleUsers(roleId, { includeInactive: false });
    if (roleUsers.success && roleUsers.data.users.length > 0) {
      return {
        success: false,
        message: `Cannot delete role. It is assigned to ${roleUsers.data.users.length} Employee(s). Remove all Employee assignments first.`
      };
    }

    // Check if role has child roles
    const childRoles = await RoleModel.getChildRoles(roleId);

    if (childRoles.success && childRoles.data.length > 0) {
      return {
        success: false,
        message: `Cannot delete role. It has ${childRoles.data.length} child role(s). Remove child roles first.`
      };
    }

    // Soft delete the role
    const deleteResult = await RoleModel.delete(roleId, deletedBy);

    return {
      success: deleteResult.success,
      message: deleteResult.success ? 'Role deleted successfully' : deleteResult.message,
      data: deleteResult.success ? { roleId, deletedBy, deletedAt: new Date() } : null
    };

  } catch (error) {
    console.error('Error in deleteRole:', error);
    return {
      success: false,
      message: 'Role deletion failed',
      error: error.message
    };
  }
};


/**
 * Assign permissions to a role
 *
 * @param {string} roleId - Role ID
 * @param {Array} permissionIds - Array of permission IDs
 * @param {string} assignedBy - ID of user making the assignment
 * @returns {Promise<Object>} Permission assignment result
 */
const assignPermissions = async (roleId, permissionIds, assignedBy) => {
  try {
    // Validate input using Yup
    const validatedData = await rbacSchemas.rolePermissionAssignSchema.validate({
      roleId,
      permissionIds
    });

    // Check if role exists
    const role = await RoleModel.findById(validatedData.roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Assign permissions
    const assignResult = await RolePermissionModel.assignPermissions(
      validatedData.roleId,
      validatedData.permissionIds,
      assignedBy
    );

    return {
      success: assignResult.success,
      message: assignResult.success ? 'Permissions assigned successfully' : assignResult.message,
      data: assignResult.data
    };

  } catch (error) {
    console.error('Error in assignPermissions:', error);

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
 * Remove permissions from a role
 *
 * @param {string} roleId - Role ID
 * @param {Array} permissionIds - Array of permission IDs to remove
 * @param {string} removedBy - ID of user removing the permissions
 * @returns {Promise<Object>} Permission removal result
 */
const removePermissions = async (roleId, permissionIds, removedBy) => {
  try {
    // Validate input using Yup
    const validatedData = await rbacSchemas.rolePermissionRemoveSchema.validate({
      roleId,
      permissionIds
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
    const removeResult = await RolePermissionModel.removePermissions(
      validatedData.roleId,
      validatedData.permissionIds,
      removedBy
    );

    return {
      success: removeResult.success,
      message: removeResult.success ? 'Permissions removed successfully' : removeResult.message,
      data: removeResult.data
    };

  } catch (error) {
    console.error('Error in removePermissions:', error);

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
 * Get role permissions with details
 *
 * @param {string} roleId - Role ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Role permissions result
 */
const getRolePermissions = async (roleId, options = {}) => {
  try {
    const { includeInherited = false, groupByModule = false } = options;

    // Check if role exists
    const role = await RoleModel.findById(roleId);
    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Get role permissions
    const permissionsResult = await RolePermissionModel.getRolePermissions(roleId, {
      includeInherited,
      groupByModule
    });

    return {
      success: permissionsResult.success,
      message: permissionsResult.success ? 'Role permissions retrieved successfully' : permissionsResult.message,
      data: permissionsResult.data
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
 * Get role hierarchy (parent and child roles)
 *
 * @param {string} roleId - Role ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Role hierarchy result
 */
const getRoleHierarchy = async (roleId, options = {}) => {
  try {
    const { includePermissions = false, maxDepth = 5 } = options;

    // Check if role exists
    const role = await RoleModel.findById(roleId);

    if (!role) {
      return {
        success: false,
        message: 'Role not found'
      };
    }

    // Get role hierarchy
    const hierarchyResult = await RoleModel.getRoleHierarchy(roleId, {
      includePermissions,
      maxDepth
    });
    if (isEmpty(hierarchyResult)) {
      return {
        success: false,
        message: 'No hierarchy Results',
        data: []
      };
    }
    return {
      success: true,
      message: 'Role hierarchy retrieved successfully',
      data: hierarchyResult
    };

  } catch (error) {
    console.error('Error in getRoleHierarchy:', error);
    return {
      success: false,
      message: 'Failed to retrieve role hierarchy',
      error: error.message
    };
  }
};

/**
 * Get role statistics
 *
 * @param {string|null} roleId - Role ID (null for all roles)
 * @returns {Promise<Object>} Role statistics result
 */
const getRoleStatistics = async (roleId = null) => {
  try {
    const statsResult = await RoleModel.getStatistics(roleId);

    return {
      success: statsResult.success,
      message: statsResult.success ? 'Role statistics retrieved successfully' : statsResult.message,
      data: statsResult.data
    };

  } catch (error) {
    console.error('Error in getRoleStatistics:', error);
    return {
      success: false,
      message: 'Failed to retrieve role statistics',
      error: error.message
    };
  }
};

/**
 * Duplicate a role with new name
 *
 * @param {string} roleId - Source role ID
 * @param {Object} duplicateData - Duplication data
 * @param {string} createdBy - ID of user creating the duplicate
 * @returns {Promise<Object>} Role duplication result
 */
const duplicateRole = async (roleId, duplicateData, createdBy) => {
  try {
    // Validate duplicate data using Yup
    // const validatedData = await rbacSchemas.roleDuplicateSchema.validate(duplicateData, {
    //   stripUnknown: true,
    //   abortEarly: false
    // });

    // Check if source role exists
    const sourceRole = await RoleModel.findById(roleId, { includePermissions: true });
    if (!sourceRole) {
      return {
        success: false,
        message: 'Source role not found'
      };
    }

    // Check if new role name already exists
    const existingRole = await RoleModel.findByName(duplicateData.name);
    if (existingRole) {
      return {
        success: false,
        message: 'Role with this name already exists',
        field: 'name'
      };
    }

    // Create duplicate role data
    const newRoleData = {
      name: duplicateData.name,
      description: duplicateData.description || `Copy of ${sourceRole.description}`,
      priority: duplicateData.priority || sourceRole.priority + 1,
      isSystem: false, // Duplicated roles are never system roles
      isActive: duplicateData.isActive !== undefined ? duplicateData.isActive : sourceRole.isActive,
      parentId: duplicateData.parentId || sourceRole.parentId
    };

    // Create the new role
    const newRole = await RoleModel.create({
      ...newRoleData,
      createdBy
    });

    if (!newRole.success) {
      return {
        success: false,
        message: 'Failed to create duplicate role',
        error: newRole.error
      };
    }

    // Copy permissions if requested
    if (duplicateData.copyPermissions && sourceRole.permissions && sourceRole.permissions.length > 0) {
      const permissionIds = sourceRole.permissions.map(p => p.id);
      await RolePermissionModel.assignPermission(newRole.data.id, permissionIds, createdBy);
    }

    return {
      success: true,
      message: 'Role duplicated successfully',
      data: {
        sourceRole: { id: roleId, name: sourceRole.name },
        newRole: newRole.data
      }
    };

  } catch (error) {
    console.error('Error in duplicateRole:', error);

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
      message: 'Role duplication failed',
      error: error.message
    };
  }
};

/**
 * Bulk create roles
 *
 * @param {Array} rolesData - Array of role data objects
 * @param {string} createdBy - ID of user creating the roles
 * @returns {Promise<Object>} Bulk creation result
 */
const bulkCreateRoles = async (rolesData, createdBy) => {
  try {
    // Validate bulk data using Yup
    const validatedData = await rbacSchemas.role.roleBulkCreateSchema.validate({ roles: rolesData });

    const results = {
      successful: [],
      failed: [],
      total: validatedData.roles.length
    };

    // Process each role
    for (const roleData of validatedData.roles) {
      try {
        const result = await createRole(roleData, createdBy);

        if (result.success) {
          results.successful.push({
            name: roleData.name,
            id: result.data.id
          });
        } else {
          results.failed.push({
            name: roleData.name,
            error: result.message
          });
        }
      } catch (error) {
        results.failed.push({
          name: roleData.name || 'Unknown',
          error: error.message
        });
      }
    }

    return {
      success: true,
      message: `Processed ${results.total} roles: ${results.successful.length} successful, ${results.failed.length} failed`,
      data: results
    };

  } catch (error) {
    console.error('Error in bulkCreateRoles:', error);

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
      message: 'Bulk role creation failed',
      error: error.message
    };
  }
};

module.exports = {
  createRole,
  updateRole,
  getRoleById,
  getAllRoles,
  deleteRole,
  assignPermissions,
  removePermissions,
  getRolePermissions,
  getRoleHierarchy,
  getRoleStatistics,
  duplicateRole,
  bulkCreateRoles,
  createRoleWithPermissions,        // Individual assignments (safer)
  createRoleWithPermissionsBulk     // Bulk assignment (more efficient)
};
