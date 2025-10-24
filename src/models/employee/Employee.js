/**
 * File: src/models/employee/Employee.js
 * Employee Model - MySQL2 Database Operations
 *
 * Handles all employee-related database operations using raw SQL queries
 */

const { executeQuery } = require('../database');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { convertObjectKeysToSnakeCase } = require('../../utils/helpers');

class EmployeeModel {
  /**
     * Create a new employee record
     *
     * @param {Object} employeeData - Employee information
     * @returns {Promise<Object>} Created employee object
     */
  static async create(employeeData) {
    try {
      const {
        username,
        firstName,
        lastName,
        employeeId,
        email,
        password,
        phone,
        salary = null,
        shiftStart = null,
        shiftEnd = null,
        emailVerified = false,
        isActive = true,
        createdBy = null
      } = employeeData;

      // Hash password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      const insertQuery = `
        INSERT INTO employees (
          username, first_name, last_name, employee_id, email, password,
          phone, salary, shift_start, shift_end, email_verified,
          is_active, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;

      const params = [
        username.toLowerCase(),
        firstName,
        lastName,
        employeeId,
        email.toLowerCase(),
        hashedPassword,
        phone,
        salary,
        shiftStart,
        shiftEnd,
        emailVerified ? 1 : 0,
        isActive ? 1 : 0,
        createdBy
      ];

      const result = await executeQuery(insertQuery, params);

      console.log(`✅ Employee created with ID: ${result.insertId}`);
      return await this.findById(result.insertId);

    } catch (error) {
      console.error('❌ Error creating employee:', error);

      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage.includes('email')) {
          throw new Error('Email address already exists');
        }
        if (error.sqlMessage.includes('username')) {
          throw new Error('Username already taken');
        }
        if (error.sqlMessage.includes('employee_id')) {
          throw new Error('Employee ID already exists');
        }
      }

      throw new Error(`Failed to create employee: ${error.message}`);
    }
  }

  /**
     * Find employee by ID (employeePK)
     *
     * @param {number} employeeId - Employee primary key
     * @returns {Promise<Object|null>} Employee object or null
     */
  static async findById(employeeId) {
    try {
      const query = `
        SELECT 
          employeePK, username, first_name, last_name, 
          employee_id, email, phone, salary, shift_start, shift_end,
          email_verified, email_verified_at, is_active,
          created_at, created_by, updated_at, updated_by
        FROM employees 
        WHERE employeePK = ?
      `;

      const results = await executeQuery(query, [employeeId]);

      if (results.length === 0) {
        return null;
      }

      return this._formatEmployeeObject(results[0]);

    } catch (error) {
      console.error('❌ Error finding employee by ID:', error);
      throw new Error(`Failed to find employee: ${error.message}`);
    }
  }
  /**
     * Find employee by ID (actual EMP_ID)
     *
     * @param {number} employeeId - Employee ID
     * @returns {Promise<Object|null>} Employee object or null
     */
  static async findByEmployeeId(employeeId) {
    try {
      const query = `
        SELECT 
          employeePK, username, first_name, last_name, 
          employee_id, email, phone, salary, shift_start, shift_end,
          email_verified, email_verified_at, is_active,
          created_at, created_by, updated_at, updated_by
        FROM employees 
        WHERE employee_id = ?
      `;

      const results = await executeQuery(query, [employeeId]);

      if (results.length === 0) {
        return null;
      }

      return this._formatEmployeeObject(results[0]);

    } catch (error) {
      console.error('❌ Error finding employee by ID:', error);
      throw new Error(`Failed to find employee: ${error.message}`);
    }
  }

  /**
     * Find employee by email
     *
     * @param {string} email - Employee email
     * @param {boolean} includePassword - Include password hash
     * @returns {Promise<Object|null>} Employee object or null
     */
  static async findByEmail(email, includePassword = false) {
    try {
      const selectFields = includePassword
        ? `employeePK, username, first_name, last_name, employee_id, email,
           password, phone, salary, shift_start, shift_end, email_verified,
           email_verified_at, is_active, created_at, created_by, updated_at, updated_by`
        : `employeePK, username, first_name, last_name, employee_id, email,
           phone, salary, shift_start, shift_end, email_verified,
           email_verified_at, is_active, created_at, created_by, updated_at, updated_by`;

      const query = `
        SELECT ${selectFields}
        FROM employees 
        WHERE email = ?
      `;

      const results = await executeQuery(query, [email.toLowerCase()]);

      if (results.length === 0) {
        return null;
      }

      const employee = this._formatEmployeeObject(results[0]);
      if (includePassword && results[0].password) {
        employee.password = results[0].password;
      }

      return employee;

    } catch (error) {
      console.error('❌ Error finding employee by email:', error);
      throw new Error(`Failed to find employee: ${error.message}`);
    }
  }

  /**
     * Find employee by username
     *
     * @param {string} username - Employee username
     * @returns {Promise<Object|null>} Employee object or null
     */
  static async findByUsername(username) {
    try {
      const query = `
        SELECT 
          employeePK, username, first_name, last_name, employee_id, email,
          phone, salary, shift_start, shift_end, email_verified,
          email_verified_at, is_active, created_at, created_by, 
          updated_at, updated_by
        FROM employees 
        WHERE username = ?
      `;

      const results = await executeQuery(query, [username.toLowerCase()]);

      if (results.length === 0) {
        return null;
      }

      return this._formatEmployeeObject(results[0]);

    } catch (error) {
      console.error('❌ Error finding employee by username:', error);
      throw new Error(`Failed to find employee: ${error.message}`);
    }
  }


  /**
     * Get all employees with filters and pagination
     *
     * @param {Object} filters - Search filters
     * @param {Object} pagination - Pagination options
     * @returns {Promise<Object>} Employees list with pagination
     */
  static async findAll(filters = {}, pagination = {}) {
    try {
      const {
        search = '',
        isActive = null,
        emailVerified = null,
        createdAfter = null,
        createdBefore = null
      } = filters;

      const {
        page = 1,
        pageSize = 10,
        sortBy = 'created_at',
        sortOrder = 'DESC'
      } = pagination;

      // Build WHERE conditions
      const conditions = [];
      const params = [];

      if (search) {
        conditions.push(`(first_name LIKE ? OR last_name LIKE ? OR email LIKE ? 
                         OR username LIKE ? OR employee_id LIKE ?)`);
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
      }

      if (isActive !== null) {
        conditions.push('is_active = ?');
        params.push(isActive ? 1 : 0);
      }

      if (emailVerified !== null) {
        conditions.push('email_verified = ?');
        params.push(emailVerified ? 1 : 0);
      }

      if (createdAfter) {
        conditions.push('created_at >= ?');
        params.push(createdAfter);
      }

      if (createdBefore) {
        conditions.push('created_at <= ?');
        params.push(createdBefore);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Count total records
      const countQuery = `SELECT COUNT(*) as total FROM employees ${whereClause}`;
      const countResult = await executeQuery(countQuery, params);
      const totalRecords = countResult[0].total;

      // Calculate pagination
      const offset = (page - 1) * pageSize;
      const totalPages = Math.ceil(totalRecords / pageSize);

      // Get paginated results
      const query = `
        SELECT 
          employeePK, username, first_name, last_name, employee_id, email,
          phone, salary, shift_start, shift_end, email_verified,
          email_verified_at, is_active, created_at, created_by, 
          updated_at, updated_by
        FROM employees 
        ${whereClause}
        ORDER BY ${sortBy} ${sortOrder}
        LIMIT ? OFFSET ?
      `;

      const results = await executeQuery(query, [...params, pageSize, offset]);

      return {
        data: results.map(emp => this._formatEmployeeObject(emp)),
        pagination: {
          currentPage: page,
          pageSize,
          totalPages,
          totalRecords,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      };

    } catch (error) {
      console.error('❌ Error finding employees:', error);
      throw new Error(`Failed to find employees: ${error.message}`);
    }
  }

  /**
     * Update employee information
     *
     * @param {number} employeeId - Employee ID
     * @param {Object} updateData - Data to update
     * @param {string} updatedBy - User making the update
     * @returns {Promise<Object|null>} Updated employee object
     */
  static async update(employeeId, updated_data, updatedBy = null) {

    const updateData = convertObjectKeysToSnakeCase(updated_data);
    try {
      const allowedFields = [
        'first_name', 'last_name', 'employee_id', 'email', 'phone',
        'salary', 'shift_start', 'shift_end', 'is_active', 'email_verified'
      ];


      const updateFields = {};
      Object.keys(updateData).forEach(key => {
        if (allowedFields.includes(key) && updateData[key] !== undefined) {
          updateFields[key] = updateData[key];
        }
      });

      if (Object.keys(updateFields).length === 0) {
        throw new Error('No valid fields to update');
      }

      // Build dynamic update query
      const setClause = Object.keys(updateFields)
        .map(field => {
          if (field === 'email_verified' && updateFields[field] === true) {
            return `${field} = 1, email_verified_at = NOW()`;
          }
          return `${field} = ?`;
        })
        .join(', ');

      const query = `
        UPDATE employees 
        SET ${setClause}, updated_at = NOW(), updated_by = ?
        WHERE employeePK = ?
      `;

      const updateParams = Object.keys(updateFields).map(field => {
        if (field === 'email_verified' && updateFields[field] === true) {
          return null; // Skip as handled in setClause
        }
        return updateFields[field];
      }).filter(val => val !== null);

      const params = [...updateParams, updatedBy, employeeId];
      const result = await executeQuery(query, params);

      if (result.affectedRows === 0) {
        return null;
      }

      return await this.findById(employeeId);

    } catch (error) {
      console.error('❌ Error updating employee:', error);

      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage.includes('email')) {
          throw new Error('Email already exists');
        }
        if (error.sqlMessage.includes('employee_id')) {
          throw new Error('Employee ID already exists');
        }
      }

      throw new Error(`Failed to update employee: ${error.message}`);
    }
  }

  /**
     * Update employee password
     *
     * @param {number} employeeId - Employee ID
     * @param {string} newPassword - New password (plain text)
     * @returns {Promise<boolean>} Success status
     */
  static async updatePassword(employeeId, newPassword) {
    try {
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

      const query = `
        UPDATE employees 
        SET password = ?, updated_at = NOW()
        WHERE employeePK = ?
      `;

      const result = await executeQuery(query, [hashedPassword, employeeId]);

      if (result.affectedRows === 0) {
        throw new Error('Employee not found');
      }

      console.log(`✅ Password updated for employee ID: ${employeeId}`);
      return true;

    } catch (error) {
      console.error('❌ Error updating password:', error);
      throw new Error(`Failed to update password: ${error.message}`);
    }
  }

  /**
     * Verify employee password
     *
     * @param {string} email - Employee email
     * @param {string} password - Plain text password
     * @returns {Promise<Object|null>} Employee object or null if invalid
     */
  static async verifyPassword(email, password) {
    try {
      const employee = await this.findByEmail(email, true);

      if (!employee) {
        return null;
      }

      if (!employee.isActive) {
        throw new Error('Employee account is deactivated');
      }

      const isValidPassword = await bcrypt.compare(password, employee.password);

      if (!isValidPassword) {
        return null;
      }

      delete employee.password;
      return employee;

    } catch (error) {
      console.error('❌ Error verifying password:', error);
      throw error;
    }
  }

  /**
     * Delete employee (soft delete or hard delete)
     *
     * @param {number} employeeId - Employee ID
     * @param {boolean} softDelete - Soft delete flag
     * @returns {Promise<boolean>} Success status
     */
  static async delete(employeeId, softDelete = true) {
    try {
      if (softDelete) {
        // Soft delete - just set is_active to 0
        const query = `
          UPDATE employees 
          SET is_active = 0, updated_at = NOW()
          WHERE employeePK = ?
        `;

        const result = await executeQuery(query, [employeeId]);

        if (result.affectedRows === 0) {
          throw new Error('Employee not found');
        }

        console.log(`✅ Employee soft deleted: ${employeeId}`);
      } else {
        // Hard delete - actually remove from database
        const query = `
          DELETE FROM employees 
          WHERE employeePK = ?
        `;

        const result = await executeQuery(query, [employeeId]);

        if (result.affectedRows === 0) {
          throw new Error('Employee not found');
        }

        console.log(`✅ Employee hard deleted: ${employeeId}`);
      }

      return true;

    } catch (error) {
      console.error('❌ Error deleting employee:', error);
      throw new Error(`Failed to delete employee: ${error.message}`);
    }
  }

  /**
     * Check if email exists
     *
     * @param {string} email - Email to check
     * @param {number} excludeEmployeeId - Employee ID to exclude
     * @returns {Promise<boolean>} True if exists
     */
  static async emailExists(email, excludeEmployeeId = null) {
    try {
      let query = 'SELECT COUNT(*) as count FROM employees WHERE email = ?';
      const params = [email.toLowerCase()];

      if (excludeEmployeeId) {
        query += ' AND employeePK != ?';
        params.push(excludeEmployeeId);
      }

      const result = await executeQuery(query, params);
      return result[0].count > 0;

    } catch (error) {
      console.error('❌ Error checking email existence:', error);
      throw new Error(`Failed to check email: ${error.message}`);
    }
  }

  /**
     * Check if employee ID exists
     *
     * @param {string} employeeId - Employee ID to check
     * @param {number} excludePK - Primary key to exclude
     * @returns {Promise<boolean>} True if exists
     */
  static async employeeIdExists(employeeId, excludePK = null) {
    try {
      let query = 'SELECT COUNT(*) as count FROM employees WHERE employee_id = ?';
      const params = [employeeId];

      if (excludePK) {
        query += ' AND employeePK != ?';
        params.push(excludePK);
      }

      const result = await executeQuery(query, params);
      return result[0].count > 0;

    } catch (error) {
      console.error('❌ Error checking employee ID existence:', error);
      throw new Error(`Failed to check employee ID: ${error.message}`);
    }
  }

  /**
     * Get employee statistics
     *
     * @returns {Promise<Object>} Statistics object
     */
  static async getStatistics() {
    try {
      const query = `
        SELECT 
          COUNT(*) as total_employees,
          SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_employees,
          SUM(CASE WHEN email_verified = 1 THEN 1 ELSE 0 END) as verified_employees,
          AVG(salary) as average_salary,
          MIN(salary) as min_salary,
          MAX(salary) as max_salary
        FROM employees
      `;

      const result = await executeQuery(query);
      return result[0];

    } catch (error) {
      console.error('❌ Error getting statistics:', error);
      throw new Error(`Failed to get statistics: ${error.message}`);
    }
  }


  /**
   * Store or update a hashed refresh token for an employee
   * @param {number} employeeId
   * @param {string} hashedToken - bcrypt-hashed refresh token
   * @param {Date|string} expiresAt
   * @returns {Promise<boolean>}
   */
  static async storeRefreshToken(employeeId, hashedToken, expiresAt) {
    try {
      const query = `
        INSERT INTO employee_refresh_tokens (employee_id, refresh_token, expires_at)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
          refresh_token = VALUES(refresh_token),
          expires_at = VALUES(expires_at),
          updated_at = NOW(),
          is_revoked = 0
      `;
      const result = await executeQuery(query, [employeeId, hashedToken, expiresAt]);
      console.log(`✅ Stored refresh token for employee ${employeeId}`);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('❌ Error storing refresh token:', error);
      throw new Error(`Failed to store refresh token: ${error.message}`);
    }
  }

  /**
 * Get refresh token record by employee id
 * @param {number} employeeId
 * @returns {Promise<Object|null>}
 */
  static async getRefreshTokenByEmployeeId(employeeId) {
    try {
      const query = `
        SELECT *
        FROM employee_refresh_tokens
        WHERE employee_id = ${employeeId}
        LIMIT 1
      `;
      const result = await executeQuery(query);
      return result.length ? result[0] : null;
    } catch (error) {
      console.error('❌ Error fetching refresh token by employee id:', error);
      throw new Error(`Failed to get refresh token: ${error.message}`);
    }
  }

  /**
 * Revoke refresh token for employee (on logout)
 * @param {number} employeeId
 * @returns {Promise<boolean>}
 */
  static async revokeRefreshToken(employeeId) {
    try {
      const query = `
        UPDATE employee_refresh_tokens
        SET is_revoked = 1, updated_at = NOW()
        WHERE employee_id = ?
      `;
      const result = await executeQuery(query, [employeeId]);
      console.log(`✅ Revoked refresh token for employee ${employeeId}`);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('❌ Error revoking refresh token:', error);
      throw new Error(`Failed to revoke refresh token: ${error.message}`);
    }
  }

  /**
     * Format employee object for consistent output
     *
     * @private
     * @param {Object} row - Raw employee data from database
     * @returns {Object} Formatted employee object
     */
  static _formatEmployeeObject(row) {
    return {
      id: row.employeePK,
      username: row.username,
      firstName: row.first_name,
      lastName: row.last_name,
      fullName: `${row.first_name} ${row.last_name}`.trim(),
      employeeId: row.employee_id,
      email: row.email,
      phone: row.phone,
      salary: row.salary,
      shiftStart: row.shift_start,
      shiftEnd: row.shift_end,
      emailVerified: Boolean(row.email_verified),
      emailVerifiedAt: row.email_verified_at,
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
      createdBy: row.created_by,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
      ...(row.password && { password: row.password })
    };
  }
}

module.exports = EmployeeModel;
