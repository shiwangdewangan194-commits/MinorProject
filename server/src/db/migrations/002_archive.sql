-- 002_archive.sql: Add archived_at column to vehicles for soft deletion

ALTER TABLE `vehicles` ADD COLUMN `archived_at` DATETIME NULL DEFAULT NULL;
CREATE INDEX `idx_vehicles_archived_at` ON `vehicles` (`archived_at`);
