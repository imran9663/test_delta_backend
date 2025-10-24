/**
 * File: src/schemas/employee/employeeSchema.js
 * Employee Validation Schemas
 *
 * This file contains Yup validation schemas for employee management operations.
 * It validates employee creation, updates, password changes, and related fields.
 *
 * For beginners:
 * - These schemas validate the data sent for employee operations
 * - We check that required fields are provided and in correct format
 * - We validate email, phone, salary, shifts, and other employee-specific data
 * - This prevents invalid data from reaching our database and improves security
 */

const yup = require('yup');
const { idSchema } = require('../common/baseSchema');

/**
 * Base schemas for common fields
 */
const baseEmployeeFields = {
  username: yup
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(50, 'Username must be less than 50 characters')
    .required('Username is required')
    .matches(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens')
    .label('Username'),

  firstName: yup
    .string()
    .trim()
    .max(50, 'First name must be less than 50 characters')
    .required('First name is required')
    .matches(/^[a-zA-Z\s'-]+$/, 'First name can only contain letters, spaces, hyphens, and apostrophes')
    .label('First Name'),

  lastName: yup
    .string()
    .trim()
    .max(50, 'Last name must be less than 50 characters')
    .required('Last name is required')
    .matches(/^[a-zA-Z\s'-]+$/, 'Last name can only contain letters, spaces, hyphens, and apostrophes')
    .label('Last Name'),

  email: yup
    .string()
    .trim()
    .email('Email must be a valid email address')
    .max(100, 'Email must be less than 100 characters')
    .required('Email is required')
    .label('Email'),

  phone: yup
    .string()
    .trim()
    .matches(
      /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/,
      'Phone number is invalid'
    )
    .required('Phone number is required')
    .label('Phone'),

  employeeId: yup
    .string()
    .trim()
    .max(50, 'Employee ID must be less than 50 characters')
    .matches(/^[a-zA-Z0-9_-]+$/, 'Employee ID can only contain letters, numbers, underscores, and hyphens')
    .nullable()
    .transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    })
    .label('Employee ID'),

  salary: yup
    .number()
    .positive('Salary must be a positive number')
    .max(999999999.99, 'Salary is too high')
    .nullable()
    .transform((value, originalValue) => {
      if (originalValue === '' || originalValue === null) return null;
      const num = Number(originalValue);
      return isNaN(num) ? null : num;
    })
    .label('Salary'),

  shiftStart: yup
    .string()
    .trim()
    .matches(
      /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
      'Shift start time must be in HH:MM format (e.g., 09:00)'
    )
    .nullable()
    .transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    })
    .label('Shift Start Time'),

  shiftEnd: yup
    .string()
    .trim()
    .matches(
      /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
      'Shift end time must be in HH:MM format (e.g., 17:00)'
    )
    .nullable()
    .transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    })
    .label('Shift End Time'),

  isActive: yup
    .boolean()
    .default(true)
    .label('Is Active'),

  emailVerified: yup
    .boolean()
    .default(false)
    .label('Email Verified')
};

/**
 * Create employee validation schema
 * Validates all required fields when creating a new employee
 */
const createEmployeeSchema = yup.object().shape({
  ...baseEmployeeFields,

  password: yup
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be less than 128 characters')
    .required('Password is required')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      'Password must contain at least one lowercase, one uppercase, one number, and one special character (@$!%*?&)'
    )
    .label('Password'),

  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Please confirm your password')
    .label('Confirm Password'),

  roleId: idSchema
    .label('Role Id')
    .required('Role id Required')

});

/**
 * Update employee validation schema
 * Validates fields when updating an existing employee
 * All fields are optional except those being specifically updated
 */
const updateEmployeeSchema = yup.object().shape({
  firstName: baseEmployeeFields.firstName.notRequired(),

  lastName: baseEmployeeFields.lastName.notRequired(),

  email: baseEmployeeFields.email.notRequired(),

  phone: baseEmployeeFields.phone.notRequired(),

  employeeId: baseEmployeeFields.employeeId.notRequired(),

  salary: baseEmployeeFields.salary.notRequired(),

  shiftStart: baseEmployeeFields.shiftStart.notRequired(),

  shiftEnd: baseEmployeeFields.shiftEnd.notRequired(),

  isActive: baseEmployeeFields.isActive.notRequired(),

  emailVerified: baseEmployeeFields.emailVerified.notRequired()
});

/**
 * Update employee password validation schema
 * Validates current password, new password, and confirmation
 */
const updateEmployeePasswordSchema = yup.object().shape({
  currentPassword: yup
    .string()
    .min(1, 'Current password is required')
    .max(128, 'Current password is too long')
    .required('Current password is required')
    .label('Current Password'),

  newPassword: yup
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128, 'New password must be less than 128 characters')
    .required('New password is required')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      'Password must contain at least one lowercase, one uppercase, one number, and one special character'
    )
    .label('New Password'),

  confirmPassword: yup
    .string()
    .oneOf([yup.ref('newPassword')], 'Passwords must match')
    .required('Please confirm your new password')
    .label('Confirm Password')
});

/**
 * Employee login validation schema
 * Validates email/username and password for employee authentication
 */
const employeeLoginSchema = yup.object().shape({
  identifier: yup
    .string()
    .trim()
    .required('Email or username is required')
    .label('Email or Username'),

  password: yup
    .string()
    .min(1, 'Password is required')
    .max(128, 'Password is too long')
    .required('Password is required')
    .label('Password'),

  rememberMe: yup
    .boolean()
    .default(false)
    .label('Remember Me'),

  deviceName: yup
    .string()
    .trim()
    .max(100, 'Device name must be less than 100 characters')
    .nullable()
    .transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    })
    .label('Device Name'),

  deviceType: yup
    .string()
    .oneOf(['web', 'mobile', 'tablet', 'desktop', 'api'], 'Invalid device type')
    .default('web')
    .label('Device Type')
});

/**
 * Bulk create employees validation schema
 * For importing multiple employees from CSV or Excel
 */
const bulkCreateEmployeesSchema = yup.object().shape({
  employees: yup
    .array()
    .of(createEmployeeSchema)
    .required('Employees data is required')
    .min(1, 'At least one employee is required')
    .max(1000, 'Cannot import more than 1000 employees at once')
    .label('Employees'),

  generateRandomPasswords: yup
    .boolean()
    .default(false)
    .label('Generate Random Passwords'),

  sendWelcomeEmails: yup
    .boolean()
    .default(true)
    .label('Send Welcome Emails')
});

/**
 * Employee search/filter validation schema
 * Validates search and filter parameters for employee listing
 */
const employeeSearchSchema = yup.object().shape({
  search: yup
    .string()
    .trim()
    .max(100, 'Search term must be less than 100 characters')
    .nullable()
    .label('Search'),

  isActive: yup
    .boolean()
    .nullable()
    .label('Active Status'),

  emailVerified: yup
    .boolean()
    .nullable()
    .label('Email Verified Status'),

  page: yup
    .number()
    .integer('Page must be a whole number')
    .positive('Page must be greater than 0')
    .default(1)
    .label('Page'),

  pageSize: yup
    .number()
    .integer('Page size must be a whole number')
    .positive('Page size must be greater than 0')
    .max(100, 'Page size cannot exceed 100')
    .default(10)
    .label('Page Size'),

  sortBy: yup
    .string()
    .oneOf(
      [
        'created_at', 'updated_at', 'first_name', 'last_name',
        'email', 'salary', 'employee_id', 'username'
      ],
      'Invalid sort field'
    )
    .default('created_at')
    .label('Sort By'),

  sortOrder: yup
    .string()
    .oneOf(['ASC', 'DESC'], 'Sort order must be ASC or DESC')
    .default('DESC')
    .label('Sort Order'),

  createdAfter: yup
    .date()
    .nullable()
    .label('Created After'),

  createdBefore: yup
    .date()
    .nullable()
    .label('Created Before')
});

/**
 * Employee verification email validation schema
 * Validates email verification token
 */
const verifyEmployeeEmailSchema = yup.object().shape({
  token: yup
    .string()
    .trim()
    .min(10, 'Invalid verification token')
    .required('Verification token is required')
    .label('Verification Token')
});

/**
 * Resend verification email validation schema
 * Validates employee email for resending verification
 */
const resendVerificationEmailSchema = yup.object().shape({
  email: baseEmployeeFields.email
});

/**
 * Employee profile update schema
 * Allows employees to update their own profile (limited fields)
 */
const employeeProfileUpdateSchema = yup.object().shape({
  phone: baseEmployeeFields.phone.notRequired(),

  shiftStart: baseEmployeeFields.shiftStart.notRequired(),

  shiftEnd: baseEmployeeFields.shiftEnd.notRequired()
});

/**
 * Bulk update employee status validation schema
 * For updating multiple employees' active status
 */
const bulkUpdateEmployeeStatusSchema = yup.object().shape({
  employeeIds: yup
    .array()
    .of(yup.number().integer().positive())
    .required('Employee IDs are required')
    .min(1, 'At least one employee ID is required')
    .max(500, 'Cannot update more than 500 employees at once')
    .label('Employee IDs'),

  isActive: yup
    .boolean()
    .required('Active status is required')
    .label('Is Active')
});

/**
 * Shift validation schema
 * Validates shift start and end times with logical checks
 */
const shiftValidationSchema = yup.object().shape({
  shiftStart: baseEmployeeFields.shiftStart.required('Shift start time is required'),

  shiftEnd: baseEmployeeFields.shiftEnd.required('Shift end time is required')
}).test('shift-order', 'Shift end time must be after shift start time', (values) => {
  const { shiftStart, shiftEnd } = values;

  if (!shiftStart || !shiftEnd) {
    return true; // Let required validation handle missing values
  }

  const [startHour, startMin] = shiftStart.split(':').map(Number);
  const [endHour, endMin] = shiftEnd.split(':').map(Number);

  const startTotalMin = startHour * 60 + startMin;
  const endTotalMin = endHour * 60 + endMin;

  return endTotalMin > startTotalMin;
});

/**
 * Custom validation functions for employee operations
 */
const employeeValidationHelpers = {
  /**
     * Validate if employee ID format matches company standards
     */
  isValidEmployeeIdFormat: (employeeId) => {
    if (!employeeId) return true;

    // Example: EMP-2024-001, EMP001, or E001
    const employeeIdRegex = /^[A-Z]{1,4}\d{3,6}$|^[A-Z]{1,4}-\d{4}-\d{3,6}$/;
    return employeeIdRegex.test(employeeId);
  },

  /**
     * Calculate age from birth date
     */
  calculateAge: (birthDate) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }

    return age;
  },

  /**
     * Validate salary range is within reasonable limits
     */
  isReasonableSalary: (salary) => {
    const minSalary = 0;
    const maxSalary = 1000000; // Adjust based on your business

    return salary >= minSalary && salary <= maxSalary;
  },

  /**
     * Format phone number to standard format
     */
  formatPhoneNumber: (phone) => {
    if (!phone) return null;

    // Remove all non-digit characters except +
    const cleaned = phone.replace(/[^\d+]/g, '');

    // Add country code if not present
    if (!cleaned.startsWith('+')) {
      return `+1${cleaned}`;
    }

    return cleaned;
  },

  /**
     * Generate secure random password
     */
  generateRandomPassword: () => {
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const special = '@$!%*?&';
    const all = uppercase + lowercase + numbers + special;

    let password = '';
    password += uppercase[Math.floor(Math.random() * uppercase.length)];
    password += lowercase[Math.floor(Math.random() * lowercase.length)];
    password += numbers[Math.floor(Math.random() * numbers.length)];
    password += special[Math.floor(Math.random() * special.length)];

    for (let i = 4; i < 12; i++) {
      password += all[Math.floor(Math.random() * all.length)];
    }

    // Shuffle password
    return password.split('').sort(() => 0.5 - Math.random()).join('');
  },

  /**
     * Validate shift does not exceed 12 hours
     */
  validateShiftDuration: (shiftStart, shiftEnd) => {
    const [startHour, startMin] = shiftStart.split(':').map(Number);
    const [endHour, endMin] = shiftEnd.split(':').map(Number);

    const startTotalMin = startHour * 60 + startMin;
    const endTotalMin = endHour * 60 + endMin;

    const durationMin = endTotalMin - startTotalMin;
    const maxDurationMin = 12 * 60; // 12 hours

    return durationMin > 0 && durationMin <= maxDurationMin;
  }
};

module.exports = {
  // Create and Update schemas
  createEmployeeSchema,
  updateEmployeeSchema,
  employeeProfileUpdateSchema,

  // Password and Authentication
  updateEmployeePasswordSchema,
  employeeLoginSchema,

  // Bulk operations
  bulkCreateEmployeesSchema,
  bulkUpdateEmployeeStatusSchema,

  // Search and Filtering
  employeeSearchSchema,

  // Email verification
  verifyEmployeeEmailSchema,
  resendVerificationEmailSchema,

  // Shifts and Validation
  shiftValidationSchema,

  // Helper functions
  employeeValidationHelpers
};
