-- =====================================================
-- Migration: Create Employee Sessions Table
-- Description: Creates the employee_sessions table for JWT token tracking and session management
-- Created: 2024-10-24
-- Version: 1.0.0
-- =====================================================

-- =====================================================
-- UP Migration - Create Table
-- =====================================================

-- Drop table if exists (for clean migration)
DROP TABLE IF EXISTS `employee_sessions`;

-- Create employee_sessions table
CREATE TABLE `employee_sessions` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `employeePK` INT(11) NOT NULL COMMENT 'Reference to the employee',
  `session_token` VARCHAR(512) NOT NULL,
  `refresh_token` VARCHAR(1000) DEFAULT NULL COMMENT 'Optional refresh token for extending sessions',
  `device_name` VARCHAR(100) DEFAULT NULL COMMENT 'Name of device',
  `device_type` ENUM('web','mobile','tablet','desktop','api') DEFAULT 'web' COMMENT 'Type of device client',
  `user_agent` TEXT DEFAULT NULL COMMENT 'Full user agent string from browser app',
  `ip_address` VARCHAR(45) NOT NULL COMMENT 'IP address when session was created',
  `country` VARCHAR(100) DEFAULT NULL COMMENT 'Country based on IP address',
  `city` VARCHAR(100) DEFAULT NULL COMMENT 'City based on IP address',
  `expires_at` TIMESTAMP NOT NULL COMMENT 'When this session expires',
  `last_used_at` TIMESTAMP NULL DEFAULT NULL COMMENT 'When session was last used for a request',
  `is_active` TINYINT(1) DEFAULT 1 COMMENT 'Whether session is still active',
  `revoked_at` TIMESTAMP NULL DEFAULT NULL COMMENT 'When session was manually revoked',
  `revoked_reason` ENUM('logout','admin_revoke','security','expired','new_login') DEFAULT NULL COMMENT 'Why session was revoked',
  `is_remember_me` TINYINT(1) DEFAULT 0 COMMENT 'Whether this is a remember me long term session',
  `is_suspicious` TINYINT(1) DEFAULT 0 COMMENT 'Flagged for suspicious activity',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'When session was created',
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'When record was last updated',
  PRIMARY KEY (`id`),
  UNIQUE KEY `session_token` (`session_token`),
  UNIQUE KEY `idx_session_token_unique` (`session_token`),
  UNIQUE KEY `refresh_token` (`refresh_token`(255)),
  UNIQUE KEY `idx_refresh_token_unique` (`refresh_token`(255)),
  KEY `idx_employeePK` (`employeePK`),
  KEY `idx_session_token` (`session_token`),
  KEY `idx_refresh_token` (`refresh_token`(768)),
  KEY `idx_expires_at` (`expires_at`),
  KEY `idx_last_used` (`last_used_at`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_is_active` (`is_active`),
  KEY `idx_ip_address` (`ip_address`(15)),
  KEY `idx_employee_active` (`employeePK`, `is_active`),
  KEY `idx_employee_device` (`employeePK`, `device_type`),
  KEY `idx_active_expires` (`is_active`, `expires_at`),
  CONSTRAINT `fk_employee_sessions_employeePK` FOREIGN KEY (`employeePK`) REFERENCES `employees` (`employeePK`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=147 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Employee login sessions and JWT token tracking';

-- =====================================================
-- DOWN Migration - Rollback (Drop Table)
-- =====================================================
-- DROP TABLE IF EXISTS `employee_sessions`;

-- =====================================================
-- End of Migration
-- =====================================================