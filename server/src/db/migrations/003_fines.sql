-- 003_fines.sql: Dynamic fines registry table

CREATE TABLE IF NOT EXISTS `fines` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `violation_type` VARCHAR(60) NOT NULL UNIQUE,
  `amount` INT UNSIGNED NOT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` VARCHAR(100) NULL,
  CONSTRAINT `chk_fines_amount` CHECK (`amount` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `fines` (`violation_type`, `amount`, `is_active`, `updated_by`) VALUES
('Over Speeding', 1500, TRUE, 'system'),
('No Seatbelt', 800, TRUE, 'system'),
('Drunk Driving', 5000, TRUE, 'system'),
('Wrong Parking', 300, TRUE, 'system'),
('Signal Jump', 1000, TRUE, 'system'),
('No Helmet', 500, TRUE, 'system')
ON DUPLICATE KEY UPDATE `amount` = VALUES(`amount`);
