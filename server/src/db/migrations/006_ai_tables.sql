-- 006_ai_tables.sql: AI monthly usage tracking and outcome event logs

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
  `type` ENUM('plate_read', 'suggest', 'summary') NOT NULL,
  `user_id` INT NOT NULL,
  `outcome` ENUM('accepted', 'rejected', 'ignored', 'error') NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_ai_events_user_type` (`user_id`, `type`),
  INDEX `idx_ai_events_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
