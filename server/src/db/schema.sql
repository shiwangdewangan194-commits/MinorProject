-- Traffic Management System (TMS) Full Schema
-- Database: MySQL 8.0, InnoDB, utf8mb4_unicode_ci

CREATE DATABASE IF NOT EXISTS `tms` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `tms`;

-- 1. Admins & Officers table
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `role` ENUM('admin', 'officer') NOT NULL,
  `badge_no` VARCHAR(20) NULL,
  `zone` VARCHAR(50) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `uq_admins_username` UNIQUE (`username`),
  CONSTRAINT `uq_admins_badge_no` UNIQUE (`badge_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Vehicles table
CREATE TABLE IF NOT EXISTS `vehicles` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `plate_no` VARCHAR(20) NOT NULL,
  `owner_name` VARCHAR(100) NOT NULL,
  `owner_cnic` VARCHAR(20) NULL,
  `owner_phone` VARCHAR(15) NOT NULL,
  `vehicle_type` ENUM('Car', 'Bike', 'Truck', 'Bus', 'Auto') NOT NULL,
  `vehicle_model` VARCHAR(60) NULL,
  `vehicle_color` VARCHAR(30) NULL,
  `archived_at` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `uq_vehicles_plate_no` UNIQUE (`plate_no`),
  INDEX `idx_vehicles_plate_no` (`plate_no`),
  INDEX `idx_vehicles_archived_at` (`archived_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Violations table
CREATE TABLE IF NOT EXISTS `violations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `vehicle_id` INT NOT NULL,
  `violation_type` VARCHAR(60) NOT NULL,
  `location` VARCHAR(150) NOT NULL,
  `officer_id` INT NOT NULL,
  `officer_name` VARCHAR(100) NOT NULL,
  `fine_amount` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `chk_violations_fine_amount` CHECK (`fine_amount` > 0),
  CONSTRAINT `fk_violations_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_violations_officer` FOREIGN KEY (`officer_id`) REFERENCES `admins` (`id`) ON DELETE RESTRICT,
  INDEX `idx_violations_officer_id` (`officer_id`),
  INDEX `idx_violations_created_at` (`created_at`),
  INDEX `idx_violations_type` (`violation_type`),
  INDEX `idx_violations_officer_created` (`officer_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Challans table
CREATE TABLE IF NOT EXISTS `challans` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `challan_no` VARCHAR(40) NOT NULL,
  `violation_id` INT NOT NULL,
  `vehicle_id` INT NOT NULL,
  `total_amount` INT UNSIGNED NOT NULL,
  `status` ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid',
  `issued_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `paid_at` DATETIME NULL,
  CONSTRAINT `uq_challans_challan_no` UNIQUE (`challan_no`),
  CONSTRAINT `uq_challans_violation_id` UNIQUE (`violation_id`),
  CONSTRAINT `chk_challans_total_amount` CHECK (`total_amount` > 0),
  CONSTRAINT `fk_challans_violation` FOREIGN KEY (`violation_id`) REFERENCES `violations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_challans_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE RESTRICT,
  INDEX `idx_challans_status` (`status`),
  INDEX `idx_challans_issued_at` (`issued_at`),
  INDEX `idx_challans_status_issued` (`status`, `issued_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Fines Registry table
CREATE TABLE IF NOT EXISTS `fines` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `violation_type` VARCHAR(60) NOT NULL UNIQUE,
  `amount` INT UNSIGNED NOT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` VARCHAR(100) NULL,
  CONSTRAINT `chk_fines_amount` CHECK (`amount` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Audit Log table
CREATE TABLE IF NOT EXISTS `audit_log` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `actor_id` INT NULL,
  `actor_name` VARCHAR(100) NOT NULL,
  `action` VARCHAR(60) NOT NULL,
  `entity` VARCHAR(60) NOT NULL,
  `entity_id` VARCHAR(100) NULL,
  `details` JSON NULL,
  `ip` VARCHAR(45) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_audit_action` (`action`),
  INDEX `idx_audit_actor_id` (`actor_id`),
  INDEX `idx_audit_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. AI Monthly Usage & Events tables
CREATE TABLE IF NOT EXISTS `ai_usage` (
  `user_id` INT NOT NULL,
  `month` CHAR(7) NOT NULL COMMENT 'YYYY-MM',
  `request_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`, `month`),
  INDEX `idx_ai_usage_month` (`month`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_events` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `type` ENUM('plate_read', 'suggest', 'summary', 'chat', 'risk_scan') NOT NULL,
  `user_id` INT NOT NULL,
  `outcome` ENUM('accepted', 'rejected', 'edited', 'ignored', 'error') NOT NULL,
  `confidence` DECIMAL(4,3) NULL,
  `suggested_type` VARCHAR(80) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_ai_events_user_type` (`user_id`, `type`),
  INDEX `idx_ai_events_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Schema Migrations table
CREATE TABLE IF NOT EXISTS `schema_migrations` (
  `version` VARCHAR(50) PRIMARY KEY,
  `applied_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
