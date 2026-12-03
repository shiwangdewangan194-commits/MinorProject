-- 008_perf_indexes.sql: Covering and composite indexes for dashboard trends and analytical reports

CREATE INDEX `idx_challans_status_paid` ON `challans` (`status`, `paid_at`, `total_amount`);
CREATE INDEX `idx_challans_issued_status_amt` ON `challans` (`issued_at`, `status`, `total_amount`);
CREATE INDEX `idx_violations_created_type_amt` ON `violations` (`created_at`, `violation_type`, `fine_amount`);
CREATE INDEX `idx_violations_type_officer_created` ON `violations` (`violation_type`, `officer_id`, `created_at`);
