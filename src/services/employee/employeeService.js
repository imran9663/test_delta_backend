/**
 * File: src/services/employee/employeeService.js
 * Employee Service - Business Logic
 */

const EmployeeModel = require('../../models/employee/Employee');
const {
  createEmployeeSchema,
  updateEmployeeSchema,
  updatePasswordSchema
} = require('../../validators/employee/employeeValidator');
const bcrypt = require('bcryptjs');

/**
 * Create a new employee
 */
const createEmployee = async (employeeData, createdBy = null) => {
  try {
    // Validate employee data
    // const validatedData = await createEmployeeSchema.validate(employeeData, {
    //   stripUnknown: true,
    //   abortEarly: false
    // });

    // Check if email already exists
    const emailExists = await EmployeeModel.emailExists(employeeData.email);
    if (emailExists) {
      return {
        success: false,
        message: 'Email address already exists',
        field: 'email'
      };
    }

    // Check if employee ID exists (if provided)
    if (employeeData.employeeId) {
      const empIdExists = await EmployeeModel.employeeIdExists(employeeData.employeeId);
      if (empIdExists) {
        return {
          success: false,
          message: 'Employee ID already exists',
          field: 'employeeId'
        };
      }
    }

    // Create employee
    const employee = await EmployeeModel.create({
      ...employeeData,
      createdBy
    });

    return {
      success: true,
      message: 'Employee created successfully',
      data: employee
    };

  } catch (error) {
    console.error('Error in createEmployee:', error);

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
      message: 'Failed to create employee',
      error: error.message
    };
  }
};

/**
 * Get employee by ID
 */
const getEmployeeById = async (employeeId) => {
  try {
    const employee = await EmployeeModel.findById(employeeId);
    if (!employee) {
      return {
        success: false,
        message: 'Employee not found'
      };
    }

    return {
      success: true,
      message: 'Employee retrieved successfully',
      data: employee
    };

  } catch (error) {
    console.error('Error in getEmployeeById:', error);
    return {
      success: false,
      message: 'Failed to retrieve employee',
      error: error.message
    };
  }
};

/**
 * Get all employees with filters
 */
const getAllEmployees = async (filters = {}, pagination = {}) => {
  try {
    const result = await EmployeeModel.findAll(filters, pagination);

    return {
      success: true,
      message: 'Employees retrieved successfully',
      data: result.data,
      pagination: result.pagination
    };

  } catch (error) {
    console.error('Error in getAllEmployees:', error);
    return {
      success: false,
      message: 'Failed to retrieve employees',
      error: error.message
    };
  }
};

/**
 * Update employee information
 */
const updateEmployee = async (employeeId, updateData, updatedBy = null) => {
  try {
    // Validate update data
    const validatedData = await updateEmployeeSchema.validate(updateData, {
      stripUnknown: true,
      abortEarly: false
    });

    // Check if email exists (if being updated)
    if (validatedData.email) {
      const emailExists = await EmployeeModel.emailExists(validatedData.email, employeeId);
      if (emailExists) {
        return {
          success: false,
          message: 'Email address already exists',
          field: 'email'
        };
      }
    }

    // Check if employee ID exists (if being updated)
    if (validatedData.employeeId) {
      const empIdExists = await EmployeeModel.employeeIdExists(validatedData.employeeId, employeeId);
      if (empIdExists) {
        return {
          success: false,
          message: 'Employee ID already exists',
          field: 'employeeId'
        };
      }
    }

    // Update employee
    const updatedEmployee = await EmployeeModel.update(employeeId, validatedData, updatedBy);

    if (!updatedEmployee) {
      return {
        success: false,
        message: 'Employee not found'
      };
    }

    return {
      success: true,
      message: 'Employee updated successfully',
      data: updatedEmployee
    };

  } catch (error) {
    console.error('Error in updateEmployee:', error);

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
      message: 'Failed to update employee',
      error: error.message
    };
  }
};

/**
 * Delete employee
 */
const deleteEmployee = async (employeeId, softDelete = true) => {
  try {
    const success = await EmployeeModel.delete(employeeId, softDelete);

    return {
      success: true,
      message: softDelete ? 'Employee deactivated successfully' : 'Employee deleted successfully'
    };

  } catch (error) {
    console.error('Error in deleteEmployee:', error);
    return {
      success: false,
      message: 'Failed to delete employee',
      error: error.message
    };
  }
};

/**
 * Update employee password
 */
const updatePassword = async (employeeId, passwordData) => {
  try {
    // Validate password data
    const validatedData = await updatePasswordSchema.validate(passwordData, {
      stripUnknown: true,
      abortEarly: false
    });

    // Get employee with password
    const employee = await EmployeeModel.findById(employeeId);
    if (!employee) {
      return {
        success: false,
        message: 'Employee not found'
      };
    }

    // Verify current password
    const empWithPassword = await EmployeeModel.findByEmail(employee.email, true);
    const isCurrentPasswordValid = await bcrypt.compare(
      validatedData.currentPassword,
      empWithPassword.password
    );

    if (!isCurrentPasswordValid) {
      return {
        success: false,
        message: 'Current password is incorrect',
        field: 'currentPassword'
      };
    }

    // Update password
    await EmployeeModel.updatePassword(employeeId, validatedData.newPassword);

    return {
      success: true,
      message: 'Password updated successfully'
    };

  } catch (error) {
    console.error('Error in updatePassword:', error);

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
      message: 'Failed to update password',
      error: error.message
    };
  }
};

/**
 * Get employee statistics
 */
const getEmployeeStatistics = async () => {
  try {
    const stats = await EmployeeModel.getStatistics();

    return {
      success: true,
      message: 'Statistics retrieved successfully',
      data: stats
    };

  } catch (error) {
    console.error('Error in getEmployeeStatistics:', error);
    return {
      success: false,
      message: 'Failed to retrieve statistics',
      error: error.message
    };
  }
};

module.exports = {
  createEmployee,
  getEmployeeById,
  getAllEmployees,
  updateEmployee,
  deleteEmployee,
  updatePassword,
  getEmployeeStatistics
};
