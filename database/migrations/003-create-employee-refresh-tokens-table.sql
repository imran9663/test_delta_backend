-- =====================================================
-- Migration: Create Employee Refresh Tokens Table
-- Description: Creates the employee_refresh_tokens table for managing refresh tokens
-- Created: 2024-10-24
-- Version: 1.0.0
-- =====================================================

-- =====================================================
-- UP Migration - Create Table
-- =====================================================

-- Drop table if exists (for clean migration)
DROP TABLE IF EXISTS `employee_refresh_tokens`;

-- Create employee_refresh_tokens table
CREATE TABLE `employee_refresh_tokens` (
  `id` BIGINT(20) NOT NULL AUTO_INCREMENT,
  `employee_id` BIGINT(20) NOT NULL,
  `refresh_token` VARCHAR(512) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `is_revoked` TINYINT(1) DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=40 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- =====================================================
-- DOWN Migration - Rollback (Drop Table)
-- =====================================================
-- DROP TABLE IF EXISTS `employee_refresh_tokens`;

-- =====================================================
-- End of Migration
-- =====================================================