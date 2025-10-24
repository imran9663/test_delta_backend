/**
 * File: src/validators/employee/employeeValidator.js
 * Employee Validation Schemas using Yup
 */

const yup = require('yup');

/**
 * Create employee validation schema
 */
const createEmployeeSchema = yup.object().shape({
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
    .label('First Name'),

  lastName: yup
    .string()
    .trim()
    .max(50, 'Last name must be less than 50 characters')
    .required('Last name is required')
    .label('Last Name'),

  employeeId: yup
    .string()
    .trim()
    .max(50, 'Employee ID must be less than 50 characters')
    .nullable()
    .label('Employee ID'),

  email: yup
    .string()
    .trim()
    .email('Email must be a valid email address')
    .max(100, 'Email must be less than 100 characters')
    .required('Email is required')
    .label('Email'),

  password: yup
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be less than 128 characters')
    .required('Password is required')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      'Password must contain at least one lowercase, one uppercase, one digit, and one special character'
    )
    .label('Password'),

  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match !!!')
    .required('Please confirm your password *')
    .label('Confirm Password'),

  phone: yup
    .string()
    .trim()
    .matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/, 'Phone number is invalid')
    .required('Phone number is required')
    .label('Phone'),

  salary: yup
    .number()
    .positive('Salary must be a positive number')
    .nullable()
    .label('Salary'),

  shiftStart: yup
    .string()
    .trim()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Shift start time must be in HH:MM format')
    .nullable()
    .label('Shift Start'),

  shiftEnd: yup
    .string()
    .trim()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Shift end time must be in HH:MM format')
    .nullable()
    .label('Shift End'),

  isActive: yup
    .boolean()
    .default(true)
    .label('Is Active')
});

/**
 * Update employee validation schema
 */
const updateEmployeeSchema = yup.object().shape({
  firstName: yup
    .string()
    .trim()
    .max(50, 'First name must be less than 50 characters')
    .label('First Name'),

  lastName: yup
    .string()
    .trim()
    .max(50, 'Last name must be less than 50 characters')
    .label('Last Name'),

  employeeId: yup
    .string()
    .trim()
    .max(50, 'Employee ID must be less than 50 characters')
    .nullable()
    .label('Employee ID'),

  email: yup
    .string()
    .trim()
    .email('Email must be a valid email address')
    .max(100, 'Email must be less than 100 characters')
    .label('Email'),

  phone: yup
    .string()
    .trim()
    .matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/, 'Phone number is invalid')
    .label('Phone'),

  salary: yup
    .number()
    .positive('Salary must be a positive number')
    .nullable()
    .label('Salary'),

  shiftStart: yup
    .string()
    .trim()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Shift start time must be in HH:MM format')
    .nullable()
    .label('Shift Start'),

  shiftEnd: yup
    .string()
    .trim()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Shift end time must be in HH:MM format')
    .nullable()
    .label('Shift End'),

  isActive: yup
    .boolean()
    .label('Is Active')
});

/**
 * Password update schema
 */
const updatePasswordSchema = yup.object().shape({
  currentPassword: yup
    .string()
    .required('Current password is required')
    .label('Current Password'),

  newPassword: yup
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128, 'New password must be less than 128 characters')
    .required('New password is required')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      'Password must contain at least one lowercase, one uppercase, one digit, and one special character'
    )
    .label('New Password'),

  confirmPassword: yup
    .string()
    .oneOf([yup.ref('newPassword')], 'Passwords must match')
    .required('Please confirm your password')
    .label('Confirm Password')
});

/**
 * Schema for employee ID parameter validation
 */
const employeeIdParamSchema = yup.object().shape({
  employeeId: yup.string()
    .required('Employee ID is required')
    .matches(/^[0-9]+$/, 'Employee ID must be a valid number')
});

/**
 * Schema for query parameters (filters, pagination, sorting)
 */
const employeeQuerySchema = yup.object().shape({
  search: yup.string()
    .trim()
    .max(100, 'Search term must not exceed 100 characters')
    .optional(),

  isActive: yup.boolean()
    .optional(),

  emailVerified: yup.boolean()
    .optional(),

  page: yup.number()
    .integer('Page must be an integer')
    .min(1, 'Page must be at least 1')
    .default(1)
    .optional(),

  pageSize: yup.number()
    .integer('Page size must be an integer')
    .min(1, 'Page size must be at least 1')
    .max(100, 'Page size must not exceed 100')
    .default(10)
    .optional(),

  sortBy: yup.string()
    .oneOf(
      [
        'created_at', 'updated_at', 'first_name', 'last_name',
        'email', 'salary', 'employee_id', 'username'
      ],
      'Invalid sort field'
    )
    .default('created_at')
    .optional(),

  sortOrder: yup.string()
    .oneOf(['ASC', 'DESC', 'asc', 'desc'], 'Sort order must be ASC or DESC')
    .default('DESC')
    .optional()
});

/**
 * Schema for delete query parameters
 */
const deleteQuerySchema = yup.object().shape({
  softDelete: yup.boolean()
    .default(true)
    .optional()
});

module.exports = {
  createEmployeeSchema,
  updateEmployeeSchema,
  updatePasswordSchema,
  employeeIdParamSchema,
  deleteQuerySchema,
  employeeQuerySchema
};
