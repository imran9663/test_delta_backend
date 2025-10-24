-- =====================================================
-- Migration: Create Employee Password Resets Table
-- Description: Creates the employee_password_resets table for managing password reset tokens and requests
-- Created: 2024-10-24
-- Version: 1.0.0
-- =====================================================

-- Drop table if exists (for clean migration)
DROP TABLE IF EXISTS `employee_password_resets`;

-- Create employee_password_resets table
CREATE TABLE `employee_password_resets` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT 'Primary key - unique identifier for each reset request',
  `email` text NOT NULL COMMENT 'Email address requesting password reset',
  `employeePK` int(11) DEFAULT NULL COMMENT 'Employee ID if employee exists (can be NULL for non-existent emails)',
  `token` varchar(255) NOT NULL COMMENT 'Unique reset token sent to employee email',
  `token_hash` varchar(255) NOT NULL COMMENT 'Hashed version of token for security comparison',
  `ip_address` varchar(45) NOT NULL COMMENT 'IP address that requested the reset',
  `user_agent` text DEFAULT NULL COMMENT 'Browser/device information',
  `expires_at` timestamp NOT NULL COMMENT 'When this reset token expires',
  `is_used` tinyint(1) DEFAULT 0 COMMENT 'Whether this token has been used',
  `used_at` timestamp NULL DEFAULT NULL COMMENT 'When token was used to reset password',
  `used_ip` varchar(45) DEFAULT NULL COMMENT 'IP address that used the token',
  `verification_attempts` int(11) DEFAULT 0 COMMENT 'Number of times this token was attempted',
  `max_attempts` int(11) DEFAULT 5 COMMENT 'Maximum allowed attempts before token becomes invalid',
  `request_count` int(11) DEFAULT 1 COMMENT 'Number of reset requests from this email today',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp() COMMENT 'When record was last updated',
  PRIMARY KEY (`id`),
  UNIQUE KEY `token` (`token`),
  KEY `idx_email` (`email`(255)),
  KEY `idx_employeePK` (`employeePK`),
  KEY `idx_token_hash` (`token_hash`),
  KEY `idx_expires_at` (`expires_at`),
  KEY `idx_is_used` (`is_used`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_ip_address` (`ip_address`),
  KEY `idx_email_active` (`email`(200),`is_used`,`expires_at`),
  KEY `idx_ip_requests` (`ip_address`,`created_at`),
  KEY `idx_token_valid` (`token`,`is_used`,`expires_at`),
  CONSTRAINT `fk_password_resets_employeePK` FOREIGN KEY (`employeePK`) REFERENCES `employees` (`employeePK`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Password reset tokens and requests for employees';

-- =====================================================
-- END OF MIGRATION
-- =====================================================