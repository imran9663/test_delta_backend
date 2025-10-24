/**
 * File: src/routes/index.js
 * Main Routes Index - Central Route Management
 *
 * This file serves as the main router configuration that imports and exports
 * all module-specific routes. It provides a centralized point for managing
 * all API endpoints across the application.
 *
 * For beginners:
 * - This file acts as a router hub
 * - All module routes are imported and exported here
 * - The main app.js imports this file to register all routes
 * - Each module has its own routes file for organization
 */

const express = require('express');
const router = express.Router();

// Import all module routes
const authRoutes = require('./auth/authRoutes');
const rbacRoutes = require('./rbac/rbacRoutes');
const employeeRoutes = require('./employee/employeeRoutes');
// const customerRoutes = require('./customer/customerRoutes');
// const orderRoutes = require('./order/orderRoutes');
// const productRoutes = require('./product/productRoutes');

// Import authentication middleware
// const { authenticateToken, optionalAuth } = require('../middleware/auth');

/**
 * ============================================================================
 * PUBLIC ROUTES (No authentication required)
 * ============================================================================
 */

/**
 * Authentication Routes
 * Base path: /api/auth
 *
 * Includes:
 * - User registration
 * - User login
 * - Email verification
 * - Token refresh
 * - Health check
 */
router.use('/auth', authRoutes);

/**
 * ============================================================================
 * PROTECTED ROUTES (Authentication required)
 * ============================================================================
 */

// Apply authentication middleware to all protected routes
// router.use(authenticateToken);

/**
 * RBAC Routes (Role-Based Access Control)
 * Base path: /api/rbac
 *
 * Includes:
 * - Role management
 * - Permission management
 * - User role assignments
 */
router.use('/rbac', rbacRoutes);

/**
 * Employee Routes
 * Base path: /api/employees
 *
 * Includes:
 * - Create employee
 * - Get all employees (with filters and pagination)
 * - Get single employee
 * - Update employee
 * - Delete employee
 * - Update employee password
 * - Employee login
 * - Employee profile update
 * - Email verification
 * - Bulk operations
 * - Statistics
 */
router.use('/employees', employeeRoutes);

/**
 * Customer Routes
 * Base path: /api/customers
 *
 * Includes:
 * - Customer management
 * - Customer profiles
 * - Customer support
 * - Customer statistics
 */
// router.use('/customers', customerRoutes);

/**
 * Order Routes
 * Base path: /api/orders
 *
 * Includes:
 * - Order creation
 * - Order tracking
 * - Order status updates
 * - Order reports
 * - Order analytics
 */
// router.use('/orders', orderRoutes);

/**
 * Product Routes
 * Base path: /api/products
 *
 * Includes:
 * - Product management
 * - Inventory management
 * - Category management
 * - Supplier management
 */
// router.use('/products', productRoutes);

/**
 * ============================================================================
 * 404 - NOT FOUND HANDLER
 * ============================================================================
 */

/**
 * Handle all unmatched routes
 */
router.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: 'Route not found',
    details: {
      method: req.method,
      path: req.path,
      timestamp: new Date().toISOString()
    }
  });
});

module.exports = router;
