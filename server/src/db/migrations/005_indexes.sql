-- 005_indexes.sql: Additional indices for filtering and reports

CREATE INDEX `idx_challans_issued_at` ON `challans` (`issued_at`);
CREATE INDEX `idx_violations_type` ON `violations` (`violation_type`);
CREATE INDEX `idx_challans_status_issued` ON `challans` (`status`, `issued_at`);
CREATE INDEX `idx_violations_officer_created` ON `violations` (`officer_id`, `created_at`);
