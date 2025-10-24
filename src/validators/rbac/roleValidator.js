/**
 * File: src/validators/rbac/roleValidator.js
 * Complete RBAC Validation - Express-Validator Style
 *
 * Comprehensive validation chains for role, permission, and user-role management operations.
 */

const { body, param, query } = require('express-validator');

// ============================================================================
// ROLE CREATION VALIDATORS
// ============================================================================

const createRoleValidator = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Role name must be between 2 and 50 characters')
    .matches(/^[a-z][a-z0-9_]*[a-z0-9]$/)
    .withMessage('Role name must start with a letter and contain only lowercase letters, numbers, and underscores')
    .custom(async (value) => {
      const reservedNames = [
        'root', 'system', 'anonymous', 'guest', 'public',
        'null', 'undefined', 'admin', 'administrator'
      ];
      if (reservedNames.includes(value.toLowerCase())) {
        throw new Error('This role name is reserved and cannot be used');
      }
    })
    .toLowerCase(),

  body('displayName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Display name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z0-9\s\-_()]+$/)
    .withMessage('Display name can only contain letters, numbers, spaces, hyphens, underscores, and parentheses'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must be less than 1000 characters')
    .escape(),

  body('parentRoleId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Parent role ID must be a positive integer'),

  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('Is active must be a boolean value')
    .toBoolean(),

  body('isDefault')
    .optional()
    .isBoolean()
    .withMessage('Is default must be a boolean value')
    .toBoolean(),

  body('maxUsers')
    .optional()
    .isInt({ min: 1, max: 10000 })
    .withMessage('Max users must be between 1 and 10000'),

  body('colorCode')
    .optional()
    .trim()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .withMessage('Color code must be a valid hex color (e.g., #FF5733 or #F57)'),

  body('icon')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Icon must be less than 50 characters')
    .matches(/^[a-z0-9\-_]+$/)
    .withMessage('Icon must contain only lowercase letters, numbers, hyphens, and underscores'),

  body('priority')
    .optional()
    .isInt({ min: -1000, max: 1000 })
    .withMessage('Priority must be between -1000 and 1000')
];

// ============================================================================
// ROLE CREATION WITH PERMISSION  VALIDATORS
// ============================================================================
/**
 * Simplified validator for testing purposes
 * Use this for quick tests without database checks
 */
const createRoleWithPermissionsValidatorSimple = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Role name is required')
    .isLength({ min: 3, max: 50 })
    .withMessage('Role name must be between 3 and 50 characters')
    .toLowerCase(),

  body('displayName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Display name must be between 2 and 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Description must be less than 255 characters'),

  body('parentId')
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage('Parent role ID must be a positive integer')
    .toInt(),

  body('priority')
    .optional()
    .isInt({ min: 0, max: 999 })
    .withMessage('Priority must be between 0 and 999')
    .toInt(),

  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('Is active must be a boolean value')
    .toBoolean(),

  body('permissions')
    .notEmpty()
    .withMessage('Permissions array is required')
    .isArray({ min: 1 })
    .withMessage('Permissions must be an array with at least one permission'),

  body('permissions.*')
    .isInt({ min: 1 })
    .withMessage('Each permission must be a valid positive integer')
    .toInt()
];
// ============================================================================
// ROLE UPDATE VALIDATORS
// ============================================================================

const updateRoleValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Role name must be between 2 and 50 characters')
    .matches(/^[a-z][a-z0-9_]*[a-z0-9]$/)
    .withMessage('Role name must start with a letter and contain only lowercase letters, numbers, and underscores')
    .custom(async (value) => {
      const reservedNames = [
        'root', 'system', 'anonymous', 'guest', 'public',
        'null', 'undefined', 'admin', 'administrator'
      ];
      if (reservedNames.includes(value.toLowerCase())) {
        throw new Error('This role name is reserved and cannot be used');
      }
    })
    .toLowerCase(),

  body('displayName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Display name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z0-9\s\-_()]+$/)
    .withMessage('Display name can only contain letters, numbers, spaces, hyphens, underscores, and parentheses'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must be less than 1000 characters')
    .escape(),

  body('parentRoleId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Parent role ID must be a positive integer'),

  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('Is active must be a boolean value')
    .toBoolean(),

  body('isDefault')
    .optional()
    .isBoolean()
    .withMessage('Is default must be a boolean value')
    .toBoolean(),

  body('maxUsers')
    .optional()
    .isInt({ min: 1, max: 10000 })
    .withMessage('Max users must be between 1 and 10000'),

  body('colorCode')
    .optional()
    .trim()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .withMessage('Color code must be a valid hex color'),

  body('icon')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Icon must be less than 50 characters')
    .matches(/^[a-z0-9\-_]+$/)
    .withMessage('Icon must contain only lowercase letters, numbers, hyphens, and underscores'),

  body('priority')
    .optional()
    .isInt({ min: -1000, max: 1000 })
    .withMessage('Priority must be between -1000 and 1000')
];

// ============================================================================
// ROLE PERMISSION VALIDATORS
// ============================================================================

const assignPermissionsValidator = [
  body('permissionIds')
    .isArray({ min: 1 })
    .withMessage('Permission IDs must be a non-empty array')
    .bail()
    .custom((value) => {
      if (!Array.isArray(value)) return false;
      return value.every(id => typeof id === 'number' && id > 0);
    })
    .withMessage('Each permission ID must be a positive number'),

  body('grantedBy')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Granted by user ID must be a positive integer'),

  body('expiresAt')
    .optional()
    .isISO8601()
    .withMessage('Expiration date must be a valid ISO date')
    .toDate()
];

const removePermissionsValidator = [
  body('permissionIds')
    .isArray({ min: 1 })
    .withMessage('Permission IDs must be a non-empty array')
    .bail()
    .custom((value) => {
      if (!Array.isArray(value)) return false;
      return value.every(id => typeof id === 'number' && id > 0);
    })
    .withMessage('Each permission ID must be a positive number')
];

// ============================================================================
// ROLE QUERY VALIDATORS
// ============================================================================

const roleQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 200 })
    .withMessage('Page size must be between 1 and 200')
    .toInt(),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query must be less than 100 characters')
    .escape(),

  query('isActive')
    .optional()
    .isBoolean()
    .withMessage('Is active must be a boolean value')
    .toBoolean(),

  query('isSystemRole')
    .optional()
    .isBoolean()
    .withMessage('Is system role must be a boolean value')
    .toBoolean(),

  query('isDefault')
    .optional()
    .isBoolean()
    .withMessage('Is default must be a boolean value')
    .toBoolean(),

  query('sortBy')
    .optional()
    .isIn(['name', 'displayName', 'priority', 'userCount', 'createdAt', 'updatedAt'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
    .toLowerCase(),

  query('includePermissions')
    .optional()
    .isBoolean()
    .withMessage('Include permissions must be a boolean value')
    .toBoolean(),

  query('includeUserCount')
    .optional()
    .isBoolean()
    .withMessage('Include user count must be a boolean value')
    .toBoolean()
];

// ============================================================================
// ROLE PARAMETER VALIDATORS
// ============================================================================

const roleIdValidator = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Role ID must be a positive integer')
    .toInt()
];

const duplicateRoleValidator = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Role name must be between 2 and 50 characters')
    .matches(/^[a-z][a-z0-9_]*[a-z0-9]$/)
    .withMessage('Role name must start with a letter and contain only lowercase letters, numbers, and underscores')
    .toLowerCase(),

  body('displayName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Display name must be between 2 and 100 characters')
];

// ============================================================================
// BULK ROLE VALIDATORS
// ============================================================================

const bulkCreateRolesValidator = [
  body('roles')
    .isArray({ min: 1, max: 50 })
    .withMessage('Roles must be a non-empty array with maximum 50 items'),

  body('roles.*.name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Each role name must be between 2 and 50 characters')
    .toLowerCase(),

  body('roles.*.displayName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Each display name must be between 2 and 100 characters'),

  body('roles.*.description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Each description must be less than 1000 characters')
    .escape(),

  body('roles.*.priority')
    .optional()
    .isInt({ min: -1000, max: 1000 })
    .withMessage('Each priority must be between -1000 and 1000')
];

// ============================================================================
// PERMISSION CREATION VALIDATORS
// ============================================================================

const createPermissionValidator = [
  body('name')
    .trim()
    .toLowerCase()
    .isLength({ min: 3, max: 100 })
    .withMessage('Permission name must be between 3 and 100 characters')
    .matches(/^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/)
    .withMessage('Permission name must follow format: module.action (e.g., users.create)'),

  body('displayName')
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Display name must be between 3 and 150 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must be less than 1000 characters')
    .escape(),

  body('module')
    .trim()
    .toLowerCase()
    .isLength({ min: 2, max: 50 })
    .withMessage('Module must be between 2 and 50 characters')
    .matches(/^[a-z][a-z0-9_]*$/)
    .withMessage('Module must start with a letter and contain only lowercase letters, numbers, and underscores'),

  body('action')
    .trim()
    .toLowerCase()
    .isLength({ min: 2, max: 50 })
    .withMessage('Action must be between 2 and 50 characters')
    .matches(/^[a-z][a-z0-9_]*$/)
    .withMessage('Action must start with a letter and contain only lowercase letters, numbers, and underscores'),

  body('resource')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Resource must be less than 50 characters')
    .matches(/^[a-z][a-z0-9_]*$/)
    .withMessage('Resource must contain only lowercase letters, numbers, and underscores'),

  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('Is active must be a boolean value')
    .toBoolean(),

  body('groupName')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Group name must be less than 50 characters'),

  body('sortOrder')
    .optional()
    .isInt({ min: 0, max: 9999 })
    .withMessage('Sort order must be between 0 and 9999'),

  body('icon')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Icon must be less than 50 characters')
    .matches(/^[a-z0-9\-_]+$/)
    .withMessage('Icon must contain only lowercase letters, numbers, hyphens, and underscores'),

  body('colorCode')
    .optional()
    .trim()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .withMessage('Color code must be a valid hex color'),

  body('accessLevel')
    .optional()
    .isIn(['basic', 'intermediate', 'advanced', 'admin'])
    .withMessage('Invalid access level'),

  body('scope')
    .optional()
    .isIn(['own', 'team', 'organization', 'global'])
    .withMessage('Invalid scope')
];

// ============================================================================
// PERMISSION UPDATE VALIDATORS
// ============================================================================

const updatePermissionValidator = [
  body('displayName')
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Display name must be between 3 and 150 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must be less than 1000 characters')
    .escape(),

  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('Is active must be a boolean value')
    .toBoolean(),

  body('groupName')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Group name must be less than 50 characters'),

  body('sortOrder')
    .optional()
    .isInt({ min: 0, max: 9999 })
    .withMessage('Sort order must be between 0 and 9999'),

  body('icon')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Icon must be less than 50 characters')
    .matches(/^[a-z0-9\-_]+$/)
    .withMessage('Icon must contain only lowercase letters, numbers, hyphens, and underscores'),

  body('colorCode')
    .optional()
    .trim()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .withMessage('Color code must be a valid hex color'),

  body('accessLevel')
    .optional()
    .isIn(['basic', 'intermediate', 'advanced', 'admin'])
    .withMessage('Invalid access level'),

  body('scope')
    .optional()
    .isIn(['own', 'team', 'organization', 'global'])
    .withMessage('Invalid scope')
];

// ============================================================================
// PERMISSION QUERY VALIDATORS
// ============================================================================

const permissionQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 200 })
    .withMessage('Page size must be between 1 and 200')
    .toInt(),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query must be less than 100 characters')
    .escape(),

  query('module')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Module filter must be less than 50 characters'),

  query('accessLevel')
    .optional()
    .isIn(['basic', 'intermediate', 'advanced', 'admin'])
    .withMessage('Invalid access level filter'),

  query('scope')
    .optional()
    .isIn(['own', 'team', 'organization', 'global'])
    .withMessage('Invalid scope filter'),

  query('isActive')
    .optional()
    .isBoolean()
    .withMessage('Is active must be a boolean value')
    .toBoolean(),

  query('sortBy')
    .optional()
    .isIn(['name', 'displayName', 'module', 'action', 'accessLevel', 'usageCount', 'createdAt'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
    .toLowerCase(),

  query('includeUsageCount')
    .optional()
    .isBoolean()
    .withMessage('Include usage count must be a boolean value')
    .toBoolean()
];

// ============================================================================
// PERMISSION PARAMETER VALIDATORS
// ============================================================================

const permissionIdValidator = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Permission ID must be a positive integer')
    .toInt()
];

const moduleParamValidator = [
  param('module')
    .trim()
    .toLowerCase()
    .isLength({ min: 2, max: 50 })
    .withMessage('Module must be between 2 and 50 characters')
    .matches(/^[a-z][a-z0-9_]*$/)
    .withMessage('Module must start with a letter and contain only lowercase letters, numbers, and underscores')
];

// ============================================================================
// PERMISSION MODULE VALIDATORS
// ============================================================================

const createModulePermissionsValidator = [
  body('actions')
    .isArray({ min: 1 })
    .withMessage('Actions must be a non-empty array')
    .bail()
    .custom((value) => {
      if (!Array.isArray(value)) return false;
      return value.every(action => typeof action === 'string' && action.length > 0);
    })
    .withMessage('Each action must be a non-empty string'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must be less than 1000 characters')
    .escape(),

  body('accessLevel')
    .optional()
    .isIn(['basic', 'intermediate', 'advanced', 'admin'])
    .withMessage('Invalid access level')
];

// ============================================================================
// BULK PERMISSION VALIDATORS
// ============================================================================

const bulkCreatePermissionsValidator = [
  body('permissions')
    .isArray({ min: 1, max: 100 })
    .withMessage('Permissions must be a non-empty array with maximum 100 items'),

  body('permissions.*.name')
    .trim()
    .toLowerCase()
    .isLength({ min: 3, max: 100 })
    .withMessage('Each permission name must be between 3 and 100 characters')
    .matches(/^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/)
    .withMessage('Each permission name must follow format: module.action'),

  body('permissions.*.displayName')
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Each display name must be between 3 and 150 characters'),

  body('permissions.*.module')
    .trim()
    .toLowerCase()
    .isLength({ min: 2, max: 50 })
    .withMessage('Each module must be between 2 and 50 characters'),

  body('permissions.*.action')
    .trim()
    .toLowerCase()
    .isLength({ min: 2, max: 50 })
    .withMessage('Each action must be between 2 and 50 characters'),

  body('permissions.*.accessLevel')
    .optional()
    .isIn(['basic', 'intermediate', 'advanced', 'admin'])
    .withMessage('Invalid access level in permissions')
];

// ============================================================================
// USER-ROLE ASSIGNMENT VALIDATORS
// ============================================================================

const assignRoleValidator = [
  body('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),

  body('roleId')
    .isInt({ min: 1 })
    .withMessage('Role ID must be a positive integer'),

  body('isPrimary')
    .optional()
    .isBoolean()
    .withMessage('Is primary must be a boolean value')
    .toBoolean(),

  body('expiresAt')
    .optional()
    .isISO8601()
    .withMessage('Expiration date must be a valid ISO date')
    .toDate(),

  body('context')
    .optional()
    .isIn(['promotion', 'demotion', 'transfer', 'project_assignment', 'temporary_duty', 'correction', 'onboarding', 'role_change', 'department_transfer'])
    .withMessage('Invalid assignment context'),

  body('assignmentReason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Assignment reason must be less than 500 characters')
    .escape(),

  body('notifyUsers')
    .optional()
    .isBoolean()
    .withMessage('Notify users must be a boolean value')
    .toBoolean()
];

// ============================================================================
// TRANSFER ROLES VALIDATORS
// ============================================================================

const transferRolesValidator = [
  body('fromUserId')
    .isInt({ min: 1 })
    .withMessage('From user ID must be a positive integer'),

  body('toUserId')
    .isInt({ min: 1 })
    .withMessage('To user ID must be a positive integer')
    .custom((value, { req }) => {
      if (value === req.body.fromUserId) {
        throw new Error('Source and target users must be different');
      }
      return true;
    }),

  body('roleId')
    .isInt({ min: 1 })
    .withMessage('Role ID must be a positive integer'),

  body('transferReason')
    .trim()
    .isIn(['resignation', 'promotion', 'department_change', 'temporary_replacement', 'permanent_replacement', 'skill_development', 'workload_redistribution'])
    .withMessage('Invalid transfer reason'),

  body('transferNote')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Transfer note must be less than 500 characters')
    .escape(),

  body('effectiveDate')
    .optional()
    .isISO8601()
    .withMessage('Effective date must be a valid ISO date')
    .toDate()
];

// ============================================================================
// REVOKE ROLE VALIDATORS
// ============================================================================

const revokeRoleValidator = [
  body('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),

  body('roleId')
    .isInt({ min: 1 })
    .withMessage('Role ID must be a positive integer'),

  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Revocation reason must be less than 500 characters')
    .escape()
];

// ============================================================================
// SET PRIMARY ROLE VALIDATORS
// ============================================================================

const setPrimaryRoleValidator = [
  body('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),

  body('roleId')
    .isInt({ min: 1 })
    .withMessage('Role ID must be a positive integer')
];

// ============================================================================
// USER-ROLE QUERY VALIDATORS
// ============================================================================

const userRolesQueryValidator = [
  query('includeInactive')
    .optional()
    .isBoolean()
    .withMessage('Include inactive must be a boolean value')
    .toBoolean(),

  query('includeExpired')
    .optional()
    .isBoolean()
    .withMessage('Include expired must be a boolean value')
    .toBoolean(),

  query('includePermissions')
    .optional()
    .isBoolean()
    .withMessage('Include permissions must be a boolean value')
    .toBoolean()
];

const roleUsersQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 200 })
    .withMessage('Page size must be between 1 and 200')
    .toInt(),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query must be less than 100 characters')
    .escape(),

  query('includeInactive')
    .optional()
    .isBoolean()
    .withMessage('Include inactive must be a boolean value')
    .toBoolean(),

  query('includeExpired')
    .optional()
    .isBoolean()
    .withMessage('Include expired must be a boolean value')
    .toBoolean()
];

const userPermissionsQueryValidator = [
  query('groupByModule')
    .optional()
    .isBoolean()
    .withMessage('Group by module must be a boolean value')
    .toBoolean(),

  query('includeRoleInfo')
    .optional()
    .isBoolean()
    .withMessage('Include role info must be a boolean value')
    .toBoolean()
];

// ============================================================================
// USER-ROLE PARAMETER VALIDATORS
// ============================================================================

const userIdValidator = [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer')
    .toInt()
];

const userRoleIdValidator = [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer')
    .toInt(),

  param('roleId')
    .isInt({ min: 1 })
    .withMessage('Role ID must be a positive integer')
    .toInt()
];

// ============================================================================
// USER PERMISSION VALIDATORS
// ============================================================================

const checkPermissionValidator = [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer')
    .toInt(),

  param('permission')
    .trim()
    .toLowerCase()
    .matches(/^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/)
    .withMessage('Permission must follow format: module.action')
];

// ============================================================================
// BULK ASSIGNMENT VALIDATORS
// ============================================================================

const bulkAssignRolesValidator = [
  body('userIds')
    .isArray({ min: 1, max: 100 })
    .withMessage('User IDs must be a non-empty array with maximum 100 items')
    .bail()
    .custom((value) => {
      if (!Array.isArray(value)) return false;
      return value.every(id => typeof id === 'number' && id > 0);
    })
    .withMessage('Each user ID must be a positive number'),

  body('roleId')
    .isInt({ min: 1 })
    .withMessage('Role ID must be a positive integer'),

  body('context')
    .isIn(['bulk_onboarding', 'department_assignment', 'project_team', 'policy_update', 'organizational_change', 'system_migration'])
    .withMessage('Invalid bulk assignment context'),

  body('assignmentReason')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Assignment reason must be between 10 and 1000 characters')
    .escape(),

  body('isPrimary')
    .optional()
    .isBoolean()
    .withMessage('Is primary must be a boolean value')
    .toBoolean(),

  body('expiresAt')
    .optional()
    .isISO8601()
    .withMessage('Expiration date must be a valid ISO date')
    .toDate()
];

// ============================================================================
// MODULE EXPORTS
// ============================================================================


// ============================================================================
// ROLE PERMISSION VALIDATORS (ADD TO EXISTING FILE)
// ============================================================================

const rolePermissionAssignValidator = [
  body('permissionIds')
    .isArray({ min: 1 })
    .withMessage('Permission IDs must be a non-empty array')
    .bail()
    .custom((value) => {
      if (!Array.isArray(value)) return false;
      return value.every(id => typeof id === 'number' && id > 0);
    })
    .withMessage('Each permission ID must be a positive number'),

  body('grantedBy')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Granted by user ID must be a positive integer'),

  body('expiresAt')
    .optional()
    .isISO8601()
    .withMessage('Expiration date must be a valid ISO date')
    .toDate()
    .custom((value) => {
      if (!value) return true;
      return new Date(value) > new Date();
    })
    .withMessage('Expiration date must be in the future'),

  body('conditions')
    .optional()
    .isObject()
    .withMessage('Conditions must be a valid object')
];

const rolePermissionRemoveValidator = [
  body('permissionIds')
    .isArray({ min: 1 })
    .withMessage('Permission IDs must be a non-empty array')
    .bail()
    .custom((value) => {
      if (!Array.isArray(value)) return false;
      return value.every(id => typeof id === 'number' && id > 0);
    })
    .withMessage('Each permission ID must be a positive number'),

  body('revocationReason')
    .optional()
    .isIn([
      'manual_removal', 'role_restructure', 'security_policy',
      'permission_deprecated', 'temporary_assignment_ended',
      'compliance_requirement', 'administrative_action'
    ])
    .withMessage('Invalid revocation reason')
];

const rolePermissionQueryValidator = [
  query('includeInactive')
    .optional()
    .isBoolean()
    .withMessage('Include inactive must be a boolean value')
    .toBoolean(),

  query('includeExpired')
    .optional()
    .isBoolean()
    .withMessage('Include expired must be a boolean value')
    .toBoolean(),

  query('includeInherited')
    .optional()
    .isBoolean()
    .withMessage('Include inherited must be a boolean value')
    .toBoolean(),

  query('groupByModule')
    .optional()
    .isBoolean()
    .withMessage('Group by module must be a boolean value')
    .toBoolean()
];

const bulkRolePermissionAssignValidator = [
  body('permissionIds')
    .isArray({ min: 1, max: 100 })
    .withMessage('Permission IDs must be a non-empty array with maximum 100 items')
    .bail()
    .custom((value) => {
      if (!Array.isArray(value)) return false;
      return value.every(id => typeof id === 'number' && id > 0);
    })
    .withMessage('Each permission ID must be a positive number'),

  body('bulkContext')
    .optional()
    .isIn([
      'role_creation', 'role_restructure', 'policy_update',
      'compliance_requirement', 'permission_migration',
      'system_update', 'administrative_action'
    ])
    .withMessage('Invalid bulk assignment context'),

  body('assignmentReason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Assignment reason must be less than 500 characters')
    .escape(),

  body('conditions')
    .optional()
    .isObject()
    .withMessage('Conditions must be a valid object'),

  body('expiresAt')
    .optional()
    .isISO8601()
    .withMessage('Expiration date must be a valid ISO date')
    .toDate()
];

const checkRolePermissionValidator = [
  param('roleId')
    .isInt({ min: 1 })
    .withMessage('Role ID must be a positive integer')
    .toInt(),

  param('permissionId')
    .isInt({ min: 1 })
    .withMessage('Permission ID must be a positive integer')
    .toInt()
];

const updateRolePermissionsValidator = [
  // Role ID validation (from URL params)
  param('id')
    .notEmpty()
    .withMessage('Role ID is required')
    .isInt({ min: 1 })
    .withMessage('Role ID must be a positive integer')
    .toInt(),

  // Permissions to ADD validation
  body('add')
    .optional()
    .isArray()
    .withMessage('Add must be an array of permission IDs')
    .custom((value) => {
      if (value && value.length > 100) {
        throw new Error('Cannot add more than 100 permissions at once');
      }
      return true;
    }),

  body('add.*')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Each permission ID in add array must be a positive integer')
    .toInt(),

  // Permissions to REMOVE validation
  body('remove')
    .optional()
    .isArray()
    .withMessage('Remove must be an array of permission IDs')
    .custom((value) => {
      if (value && value.length > 100) {
        throw new Error('Cannot remove more than 100 permissions at once');
      }
      return true;
    }),

  body('remove.*')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Each permission ID in remove array must be a positive integer')
    .toInt(),

  // At least one operation required
  body()
    .custom((value) => {
      const hasAdd = Array.isArray(value.add) && value.add.length > 0;
      const hasRemove = Array.isArray(value.remove) && value.remove.length > 0;

      if (!hasAdd && !hasRemove) {
        throw new Error('Must provide at least one permission to add or remove');
      }

      return true;
    }),

  // Check for duplicates within add array
  body('add')
    .optional()
    .custom((value) => {
      if (!value || !Array.isArray(value)) return true;

      const uniqueIds = [...new Set(value)];
      if (uniqueIds.length !== value.length) {
        throw new Error('Duplicate permission IDs found in add array');
      }
      return true;
    }),

  // Check for duplicates within remove array
  body('remove')
    .optional()
    .custom((value) => {
      if (!value || !Array.isArray(value)) return true;

      const uniqueIds = [...new Set(value)];
      if (uniqueIds.length !== value.length) {
        throw new Error('Duplicate permission IDs found in remove array');
      }
      return true;
    }),

  // Check for overlap between add and remove
  body()
    .custom((value) => {
      if (!value.add || !value.remove) return true;

      const addSet = new Set(value.add);
      const overlap = value.remove.filter(id => addSet.has(id));

      if (overlap.length > 0) {
        throw new Error(`Cannot add and remove the same permissions: ${overlap.join(', ')}`);
      }

      return true;
    })

];

module.exports = {
  // Role validators
  roleValidators: {
    createRoleValidator,
    createRoleWithPermissionsValidatorSimple,
    updateRoleValidator,
    assignPermissionsValidator,
    removePermissionsValidator,
    roleQueryValidator,
    roleIdValidator,
    duplicateRoleValidator,
    bulkCreateRolesValidator
  },

  // Permission validators
  permissionValidators: {
    createPermissionValidator,
    updatePermissionValidator,
    permissionQueryValidator,
    permissionIdValidator,
    moduleParamValidator,
    createModulePermissionsValidator,
    bulkCreatePermissionsValidator
  },

  // User-Role validators
  employeeRoleValidators: {
    assignRoleValidator,
    revokeRoleValidator,
    bulkAssignRolesValidator,
    transferRolesValidator,
    setPrimaryRoleValidator,
    userRolesQueryValidator,
    roleUsersQueryValidator,
    userPermissionsQueryValidator,
    userIdValidator,
    userRoleIdValidator,
    checkPermissionValidator
  },
  // Role Permission validators
  rolePermissionValidators: {
    rolePermissionAssignValidator,
    rolePermissionRemoveValidator,
    rolePermissionQueryValidator,
    bulkRolePermissionAssignValidator,
    checkRolePermissionValidator,
    updateRolePermissionsValidator
  },

  // Flat exports for convenience
  rolePermissionAssignValidator,
  rolePermissionRemoveValidator,
  rolePermissionQueryValidator,
  bulkRolePermissionAssignValidator,
  checkRolePermissionValidator,

  // Flat exports for convenience
  createRoleValidator,
  updateRoleValidator,
  assignPermissionsValidator,
  removePermissionsValidator,
  roleQueryValidator,
  roleIdValidator,
  duplicateRoleValidator,
  bulkCreateRolesValidator,

  createPermissionValidator,
  updatePermissionValidator,
  permissionQueryValidator,
  permissionIdValidator,
  moduleParamValidator,
  createModulePermissionsValidator,
  bulkCreatePermissionsValidator,
  updateRolePermissionsValidator,

  assignRoleValidator,
  revokeRoleValidator,
  bulkAssignRolesValidator,
  transferRolesValidator,
  setPrimaryRoleValidator,
  userRolesQueryValidator,
  roleUsersQueryValidator,
  userPermissionsQueryValidator,
  userIdValidator,
  userRoleIdValidator,
  checkPermissionValidator
};
