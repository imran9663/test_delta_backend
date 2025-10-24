/**
 * File: src/schemas/rbac/rolePermissionSchema.js
 * Role Permission Assignment Validation Schemas
 *
 * This file contains Yup validation schemas for role-permission assignment operations.
 * It validates permission assignments to roles, bulk operations, and conditions.
 *
 * For beginners:
 * - This handles validation for the many-to-many relationship between roles and permissions
 * - Ensures permissions are properly assigned to roles with valid conditions
 * - Validates expiration dates, bulk operations, and assignment metadata
 * - This maintains data integrity in our role-permission relationship system
 */

const yup = require('yup');
const {
  idSchema,
  optionalIdSchema,
  booleanSchema,
  textContentSchema,
  futureDateSchema,
  jsonSchema
} = require('../common/baseSchema');

/**
 * Assign permission to role validation schema
 * For assigning single or multiple permissions to a role
 */
const rolePermissionAssignSchema = yup.object().shape({
  // Target role
  roleId: idSchema
    .required('Role ID is required')
    .label('Role ID'),

  // Permissions to assign
  permissionIds: yup
    .array()
    .of(idSchema)
    .min(1, 'At least one permission ID is required')
    .max(100, 'Cannot assign more than 100 permissions at once')
    .required('Permission IDs are required')
    .test('unique-permissions', 'Permission IDs must be unique', (value) => {
      if (!value) return true;
      const uniqueIds = new Set(value);
      return value.length === uniqueIds.size;
    })
    .label('Permission IDs'),

  // User granting the permissions
  grantedBy: optionalIdSchema
    .label('Granted By'),

  // Assignment expiration
  expiresAt: futureDateSchema
    .nullable()
    .label('Expires At'),

  // Assignment conditions (JSON object)
  conditions: yup
    .object()
    .nullable()
    .test('valid-conditions', 'Assignment conditions must be a valid object', function (value) {
      if (!value) return true;

      // Validate common condition fields
      const allowedFields = [
        'environment', 'time_restriction', 'ip_restriction',
        'context', 'approval_required', 'temporary'
      ];

      const conditionKeys = Object.keys(value);
      const invalidKeys = conditionKeys.filter(key => !allowedFields.includes(key));

      if (invalidKeys.length > 0) {
        return this.createError({
          message: `Invalid condition fields: ${invalidKeys.join(', ')}`
        });
      }

      return true;
    })
    .label('Assignment Conditions')
});

/**
 * Remove permission from role validation schema
 * For revoking permissions from a role
 */
const rolePermissionRemoveSchema = yup.object().shape({
  // Target role
  roleId: idSchema
    .required('Role ID is required')
    .label('Role ID'),

  // Permissions to remove
  permissionIds: yup
    .array()
    .of(idSchema)
    .min(1, 'At least one permission ID is required')
    .max(100, 'Cannot remove more than 100 permissions at once')
    .required('Permission IDs are required')
    .test('unique-permissions', 'Permission IDs must be unique', (value) => {
      if (!value) return true;
      const uniqueIds = new Set(value);
      return value.length === uniqueIds.size;
    })
    .label('Permission IDs'),

  // User revoking the permissions
  revokedBy: optionalIdSchema
    .label('Revoked By'),

  // Revocation reason
  revocationReason: yup
    .string()
    .oneOf([
      'manual_removal', 'role_restructure', 'security_policy',
      'permission_deprecated', 'temporary_assignment_ended',
      'compliance_requirement', 'administrative_action'
    ], 'Invalid revocation reason')
    .default('manual_removal')
    .label('Revocation Reason')
});

/**
 * Bulk permission assignment validation schema
 * For assigning multiple permissions to a role with common settings
 */
const rolePermissionBulkAssignSchema = yup.object().shape({
  // Target role
  roleId: idSchema
    .required('Role ID is required')
    .label('Role ID'),

  // Permissions to assign
  permissionIds: yup
    .array()
    .of(idSchema)
    .min(1, 'At least one permission ID is required')
    .max(100, 'Cannot assign more than 100 permissions at once')
    .required('Permission IDs are required')
    .test('unique-permissions', 'Permission IDs must be unique', (value) => {
      if (!value) return true;
      const uniqueIds = new Set(value);
      return value.length === uniqueIds.size;
    })
    .label('Permission IDs'),

  // Common assignment settings
  grantedBy: optionalIdSchema
    .label('Granted By'),

  expiresAt: futureDateSchema
    .nullable()
    .label('Expires At'),

  conditions: yup
    .object()
    .nullable()
    .label('Assignment Conditions'),

  // Bulk operation context
  bulkContext: yup
    .string()
    .oneOf([
      'role_creation', 'role_restructure', 'policy_update',
      'compliance_requirement', 'permission_migration',
      'system_update', 'administrative_action'
    ], 'Invalid bulk assignment context')
    .default('administrative_action')
    .label('Bulk Assignment Context'),

  // Reason for bulk assignment
  assignmentReason: textContentSchema
    .max(500, 'Assignment reason must be less than 500 characters')
    .nullable()
    .label('Assignment Reason')
});

/**
 * Role permission query validation schema
 * For filtering and searching role-permission assignments
 */
const rolePermissionQuerySchema = yup.object().shape({
  // Role filtering
  roleId: optionalIdSchema
    .label('Role ID Filter'),

  roleName: yup
    .string()
    .trim()
    .max(50, 'Role name filter must be less than 50 characters')
    .nullable()
    .label('Role Name Filter'),

  // Permission filtering
  permissionId: optionalIdSchema
    .label('Permission ID Filter'),

  permissionName: yup
    .string()
    .trim()
    .max(100, 'Permission name filter must be less than 100 characters')
    .nullable()
    .label('Permission Name Filter'),

  permissionModule: yup
    .string()
    .trim()
    .max(50, 'Permission module filter must be less than 50 characters')
    .nullable()
    .label('Permission Module Filter'),

  // Assignment status filtering
  isActive: booleanSchema
    .nullable()
    .label('Is Active Filter'),

  isInherited: booleanSchema
    .nullable()
    .label('Is Inherited Filter'),

  // Date range filtering
  grantedAfter: yup
    .date()
    .nullable()
    .label('Granted After'),

  grantedBefore: yup
    .date()
    .nullable()
    .test('date-range', 'Granted before date must be after granted after date', function (value) {
      const { grantedAfter } = this.parent;
      if (!value || !grantedAfter) return true;
      return value > grantedAfter;
    })
    .label('Granted Before'),

  // Expiration filtering
  expiresAfter: yup
    .date()
    .nullable()
    .label('Expires After'),

  expiresBefore: yup
    .date()
    .nullable()
    .label('Expires Before'),

  includeExpired: booleanSchema
    .default(false)
    .label('Include Expired Assignments'),

  // Sorting
  sortBy: yup
    .string()
    .lowercase()
    .oneOf([
      'granted_at', 'expires_at', 'role_name', 'permission_name',
      'permission_module', 'is_inherited'
    ], 'Invalid sort field')
    .label('Sort By')
    .default('granted_at'),

  sortOrder: yup
    .string()
    .lowercase()
    .oneOf(['asc', 'desc'], 'Sort order must be asc or desc')
    .default('desc')
    .label('Sort Order'),

  // Pagination
  page: yup
    .number()
    .integer('Page must be a whole number')
    .min(1, 'Page must be at least 1')
    .default(1)
    .label('Page Number'),

  pageSize: yup
    .number()
    .integer('Page size must be a whole number')
    .min(1, 'Page size must be at least 1')
    .max(200, 'Page size cannot exceed 200')
    .default(50)
    .label('Page Size'),

  // Include related data
  includeRoleDetails: booleanSchema
    .default(true)
    .label('Include Role Details'),

  includePermissionDetails: booleanSchema
    .default(true)
    .label('Include Permission Details')
});

/**
 * Update role permission assignment validation schema
 * For modifying existing role-permission assignments
 */
const rolePermissionUpdateSchema = yup.object().shape({
  // Assignment ID to update
  assignmentId: idSchema
    .required('Assignment ID is required')
    .label('Assignment ID'),

  // Fields that can be updated
  expiresAt: yup
    .date()
    .min(new Date(), 'Expiration date must be in the future')
    .nullable()
    .label('Expires At'),

  conditions: yup
    .object()
    .nullable()
    .label('Assignment Conditions'),

  isActive: booleanSchema
    .label('Is Active'),

  // Update metadata
  updatedBy: idSchema
    .required('Updated by user ID is required')
    .label('Updated By'),

  updateReason: yup
    .string()
    .trim()
    .min(5, 'Update reason must be at least 5 characters')
    .max(200, 'Update reason must be less than 200 characters')
    .required('Update reason is required')
    .label('Update Reason')
});

/**
 * Permission inheritance sync validation schema
 * For syncing inherited permissions from parent roles
 */
const rolePermissionInheritanceSyncSchema = yup.object().shape({
  // Role to sync permissions for
  roleId: idSchema
    .required('Role ID is required')
    .label('Role ID'),

  // Sync options
  removeObsolete: booleanSchema
    .default(true)
    .label('Remove Obsolete Inherited Permissions'),

  updateExisting: booleanSchema
    .default(true)
    .label('Update Existing Inherited Permissions'),

  // Maximum depth to traverse
  maxDepth: yup
    .number()
    .integer('Max depth must be a whole number')
    .min(1, 'Max depth must be at least 1')
    .max(10, 'Max depth cannot exceed 10')
    .default(5)
    .label('Maximum Inheritance Depth'),

  // User performing the sync
  syncedBy: optionalIdSchema
    .label('Synced By')
});

/**
 * Role permission audit validation schema
 * For tracking and auditing role-permission changes
 */
const rolePermissionAuditSchema = yup.object().shape({
  // Target entities
  roleId: optionalIdSchema
    .label('Role ID'),

  permissionId: optionalIdSchema
    .label('Permission ID'),

  // Date range for audit
  startDate: yup
    .date()
    .required('Start date is required')
    .label('Audit Start Date'),

  endDate: yup
    .date()
    .min(yup.ref('startDate'), 'End date must be after start date')
    .max(new Date(), 'End date cannot be in the future')
    .required('End date is required')
    .label('Audit End Date'),

  // Types of changes to include
  includeAssignments: booleanSchema
    .default(true)
    .label('Include Permission Assignments'),

  includeRevocations: booleanSchema
    .default(true)
    .label('Include Permission Revocations'),

  includeUpdates: booleanSchema
    .default(true)
    .label('Include Assignment Updates'),

  includeInheritanceChanges: booleanSchema
    .default(true)
    .label('Include Inheritance Changes'),

  // Filtering options
  adminUserId: optionalIdSchema
    .label('Admin User ID Filter'),

  changeType: yup
    .string()
    .oneOf([
      'assignment', 'revocation', 'update', 'inheritance_sync',
      'expiration', 'activation', 'deactivation'
    ], 'Invalid change type')
    .nullable()
    .label('Change Type Filter'),

  // Export options
  exportFormat: yup
    .string()
    .oneOf(['json', 'csv', 'pdf'], 'Invalid export format')
    .nullable()
    .label('Export Format'),

  includeDetails: booleanSchema
    .default(false)
    .label('Include Detailed Information')
});

/**
 * Conditional permission assignment validation schema
 * For assigning permissions with specific conditions and constraints
 */
const rolePermissionConditionalAssignSchema = yup.object().shape({
  // Base assignment data
  roleId: idSchema
    .required('Role ID is required')
    .label('Role ID'),

  permissionId: idSchema
    .required('Permission ID is required')
    .label('Permission ID'),

  // Conditional settings
  conditions: yup
    .object()
    .shape({
      // Time-based conditions
      timeRestriction: yup
        .object()
        .shape({
          startTime: yup.string().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)').nullable(),
          endTime: yup.string().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)').nullable(),
          daysOfWeek: yup.array().of(yup.number().min(0).max(6)).nullable(),
          timezone: yup.string().nullable()
        })
        .nullable(),

      // IP-based conditions
      ipRestriction: yup
        .object()
        .shape({
          allowedIPs: yup.array().of(yup.string()).nullable(),
          deniedIPs: yup.array().of(yup.string()).nullable(),
          allowPrivateNetworks: yup.boolean().default(false)
        })
        .nullable(),

      // Environment-based conditions
      environment: yup
        .string()
        .oneOf(['production', 'staging', 'development', 'testing'], 'Invalid environment')
        .nullable(),

      // Context-based conditions
      context: yup
        .object()
        .shape({
          departmentRestriction: yup.array().of(yup.string()).nullable(),
          projectRestriction: yup.array().of(yup.string()).nullable(),
          resourceTypeRestriction: yup.array().of(yup.string()).nullable()
        })
        .nullable(),

      // Approval requirements
      approvalRequired: booleanSchema
        .default(false),

      approvedBy: optionalIdSchema
        .when('approvalRequired', {
          is: true,
          then: (schema) => schema.required('Approved by is required when approval is needed'),
          otherwise: (schema) => schema.nullable()
        }),

      // Temporary assignment flag
      temporary: booleanSchema
        .default(false)
    })
    .required('Conditions are required for conditional assignments')
    .label('Assignment Conditions'),

  // Assignment metadata
  grantedBy: idSchema
    .required('Granted by user ID is required')
    .label('Granted By'),

  expiresAt: yup
    .date()
    .when('conditions.temporary', {
      is: true,
      then: (schema) => schema.required('Expiration date is required for temporary assignments').min(new Date(), 'Expiration must be in the future'),
      otherwise: (schema) => schema.nullable()
    })
    .label('Expires At'),

  assignmentReason: textContentSchema
    .min(10, 'Assignment reason must be at least 10 characters')
    .max(500, 'Assignment reason must be less than 500 characters')
    .required('Assignment reason is required for conditional assignments')
    .label('Assignment Reason')
});

/**
 * Role permission validation helpers
 */
const rolePermissionValidationHelpers = {
  /**
     * Check if role-permission assignment exists
     */
  assignmentExists: async (roleId, permissionId) => {
    // TODO: Implement database check
    return {
      exists: false,
      isActive: false,
      assignment: null
    };
  },

  /**
     * Validate permission can be assigned to role
     */
  canAssignPermission: async (roleId, permissionId) => {
    // TODO: Implement business logic checks
    return {
      canAssign: true,
      blockers: [],
      warnings: []
    };
  },

  /**
     * Validate assignment conditions
     */
  validateConditions: (conditions) => {
    if (!conditions || typeof conditions !== 'object') {
      return { isValid: true, errors: [] };
    }

    const errors = [];

    // Validate time restrictions
    if (conditions.timeRestriction) {
      const { startTime, endTime } = conditions.timeRestriction;
      if (startTime && endTime && startTime >= endTime) {
        errors.push('Start time must be before end time');
      }
    }

    // Validate IP restrictions
    if (conditions.ipRestriction) {
      const { allowedIPs, deniedIPs } = conditions.ipRestriction;
      if (allowedIPs && deniedIPs) {
        const overlap = allowedIPs.filter(ip => deniedIPs.includes(ip));
        if (overlap.length > 0) {
          errors.push(`IP addresses cannot be both allowed and denied: ${overlap.join(', ')}`);
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  /**
     * Get assignment expiration recommendations
     */
  getExpirationRecommendations: (permissionType, roleType) => {
    const recommendations = {
      temporary: '7 days',
      project: '90 days',
      seasonal: '180 days',
      permanent: null
    };

    // Return recommendation based on context
    return recommendations.temporary; // Default
  },

  /**
     * Sanitize assignment data
     */
  sanitizeAssignmentData: (data) => {
    const sanitized = { ...data };

    // Ensure conditions is valid JSON object
    if (sanitized.conditions && typeof sanitized.conditions === 'string') {
      try {
        sanitized.conditions = JSON.parse(sanitized.conditions);
      } catch (error) {
        sanitized.conditions = null;
      }
    }

    // Sanitize text fields
    if (sanitized.assignmentReason) {
      sanitized.assignmentReason = sanitized.assignmentReason.trim();
    }

    if (sanitized.revocationReason) {
      sanitized.revocationReason = sanitized.revocationReason.trim();
    }

    return sanitized;
  }
};

/**
 * Role permission validation constants
 */
const rolePermissionValidationConstants = {
  // Assignment contexts
  ASSIGNMENT_CONTEXTS: {
    ROLE_CREATION: 'role_creation',
    ROLE_RESTRUCTURE: 'role_restructure',
    POLICY_UPDATE: 'policy_update',
    COMPLIANCE_REQUIREMENT: 'compliance_requirement',
    PERMISSION_MIGRATION: 'permission_migration',
    SYSTEM_UPDATE: 'system_update',
    ADMINISTRATIVE_ACTION: 'administrative_action'
  },

  // Revocation reasons
  REVOCATION_REASONS: {
    MANUAL_REMOVAL: 'manual_removal',
    ROLE_RESTRUCTURE: 'role_restructure',
    SECURITY_POLICY: 'security_policy',
    PERMISSION_DEPRECATED: 'permission_deprecated',
    TEMPORARY_ENDED: 'temporary_assignment_ended',
    COMPLIANCE: 'compliance_requirement',
    ADMINISTRATIVE: 'administrative_action'
  },

  // Validation limits
  LIMITS: {
    MAX_BULK_ASSIGNMENTS: 100,
    MAX_CONDITIONS_SIZE_KB: 10,
    MAX_ASSIGNMENT_REASON_LENGTH: 500,
    MAX_INHERITANCE_DEPTH: 10,
    MAX_CONCURRENT_ASSIGNMENTS: 1000
  },

  // Common condition types
  CONDITION_TYPES: {
    TIME_RESTRICTION: 'time_restriction',
    IP_RESTRICTION: 'ip_restriction',
    ENVIRONMENT: 'environment',
    CONTEXT: 'context',
    APPROVAL_REQUIRED: 'approval_required',
    TEMPORARY: 'temporary'
  },

  // Expiration presets (in days)
  EXPIRATION_PRESETS: {
    ONE_WEEK: 7,
    TWO_WEEKS: 14,
    ONE_MONTH: 30,
    THREE_MONTHS: 90,
    SIX_MONTHS: 180,
    ONE_YEAR: 365
  }
};

module.exports = {
  // Main role-permission schemas
  rolePermissionAssignSchema,
  rolePermissionRemoveSchema,
  rolePermissionUpdateSchema,

  // Bulk and conditional schemas
  rolePermissionBulkAssignSchema,
  rolePermissionConditionalAssignSchema,

  // Query and audit schemas
  rolePermissionQuerySchema,
  rolePermissionAuditSchema,

  // Inheritance schema
  rolePermissionInheritanceSyncSchema,

  // Helper functions and utilities
  rolePermissionValidationHelpers,
  rolePermissionValidationConstants
};
