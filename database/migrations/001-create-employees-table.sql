-- =====================================================
-- Migration: Create Employees Table
-- Description: Creates the employees table with all necessary fields, indexes, and constraints
-- Created: 2024-10-24
-- Version: 1.0.0
-- =====================================================

-- =====================================================
-- UP Migration - Create Table
-- =====================================================

-- Drop table if exists (for clean migration)
DROP TABLE IF EXISTS `employees`;

-- Create employees table
CREATE TABLE `employees` (
  -- Primary Key
  `employeePK` INT(11) NOT NULL AUTO_INCREMENT,
  
  -- Basic Information
  `username` TEXT NOT NULL,
  `first_name` TEXT DEFAULT NULL,
  `last_name` TEXT DEFAULT NULL,
  `employee_id` TEXT DEFAULT NULL,
  
  -- Contact Information
  `email` TEXT NOT NULL,
  `phone` TEXT NOT NULL,
  
  -- Authentication
  `password` TEXT NOT NULL,
  
  -- Employment Details
  `salary` DOUBLE DEFAULT NULL,
  `shift_start` TEXT DEFAULT NULL,
  `shift_end` TEXT DEFAULT NULL,
  
  -- Account Status
  `email_verified` TINYINT(1) DEFAULT 0,
  `email_verified_at` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 0,
  
  -- Audit Fields
  `created_at` TEXT DEFAULT (CURRENT_TIMESTAMP),
  `created_by` TEXT DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` TEXT DEFAULT NULL,
  
  -- Primary Key Constraint
  PRIMARY KEY (`employeePK`),
  
  -- Unique Constraints with key length for TEXT columns
  UNIQUE KEY `username` (`username`(255)),
  UNIQUE KEY `email` (`email`(255)),
  
  -- Indexes for Performance with key length
  KEY `idx_phone` (`phone`(768)),
  KEY `idx_email_verified` (`email_verified`),
  KEY `idx_is_active` (`is_active`)
  
) ENGINE=InnoDB 
  AUTO_INCREMENT=17 
  DEFAULT CHARSET=utf8mb4 
  COLLATE=utf8mb4_general_ci;

-- =====================================================
-- Verification Queries
-- =====================================================

-- Show table structure
SHOW CREATE TABLE `employees`;

-- Show all indexes
SHOW INDEXES FROM `employees`;

-- Count records
SELECT COUNT(*) as total_employees FROM `employees`;

-- =====================================================
-- DOWN Migration - Rollback (Drop Table)
-- =====================================================
-- Uncomment the following line to rollback this migration:
-- DROP TABLE IF EXISTS `employees`;

-- =====================================================
-- Migration Notes
-- =====================================================
-- 1. TEXT columns require key length specification in MySQL
-- 2. username: 255 characters (standard for usernames)
-- 3. email: 255 characters (standard for emails)
-- 4. phone: 768 characters (from original spec)
-- 5. HASH index type removed (not supported with InnoDB + TEXT columns)
-- 6. Regular BTREE indexes used instead (InnoDB default)
-- 7. All data types preserved as TEXT, DOUBLE, etc.
-- 8. Original AUTO_INCREMENT value of 17 preserved
-- 9. Default values maintained as specified
-- 10. is_active defaults to 0 (inactive)

-- =====================================================
-- Key Length Explanation for TEXT Columns
-- =====================================================
-- MySQL Limitation: TEXT/BLOB columns cannot be fully indexed
-- Solution: Specify prefix length for indexing
-- 
-- Common key lengths:
-- - username(255): First 255 chars indexed (covers most usernames)
-- - email(255): First 255 chars indexed (covers most emails)
-- - phone(768): First 768 chars indexed (as per original spec)
-- 
-- Note: HASH indexes are not available with InnoDB engine
-- InnoDB uses BTREE indexes by default (which work well for uniqueness)

-- =====================================================
-- Security Considerations
-- =====================================================
-- 1. Always hash passwords using bcryptjs (minimum 10 rounds)
-- 2. Never store plain text passwords
-- 3. Implement rate limiting on authentication endpoints
-- 4. Use prepared statements to prevent SQL injection
-- 5. Validate and sanitize all input data

-- =====================================================
-- End of Migration
-- =====================================================