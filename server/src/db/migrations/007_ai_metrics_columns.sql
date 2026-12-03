-- 007_ai_metrics_columns.sql: Extend ai_events for accuracy feedback loop

ALTER TABLE `ai_events`
  MODIFY COLUMN `outcome` ENUM('accepted', 'rejected', 'edited', 'ignored', 'error') NOT NULL;

ALTER TABLE `ai_events`
  ADD COLUMN `confidence` DECIMAL(4,3) NULL AFTER `outcome`;

ALTER TABLE `ai_events`
  ADD COLUMN `suggested_type` VARCHAR(80) NULL AFTER `confidence`;
