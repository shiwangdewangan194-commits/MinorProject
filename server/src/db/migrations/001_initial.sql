-- 001_initial.sql: Base tables for Traffic Management System (TMS)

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

CREATE TABLE IF NOT EXISTS `vehicles` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `plate_no` VARCHAR(20) NOT NULL,
  `owner_name` VARCHAR(100) NOT NULL,
  `owner_cnic` VARCHAR(20) NULL,
  `owner_phone` VARCHAR(15) NOT NULL,
  `vehicle_type` ENUM('Car', 'Bike', 'Truck', 'Bus', 'Auto') NOT NULL,
  `vehicle_model` VARCHAR(60) NULL,
  `vehicle_color` VARCHAR(30) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `uq_vehicles_plate_no` UNIQUE (`plate_no`),
  INDEX `idx_vehicles_plate_no` (`plate_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  INDEX `idx_violations_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  INDEX `idx_challans_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
