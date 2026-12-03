-- 009_ai_chat_and_fines.sql: Extend ai_events for chatbot & risk scans and ensure 6 statutory fines

ALTER TABLE `ai_events`
  MODIFY COLUMN `type` ENUM('plate_read', 'suggest', 'summary', 'chat', 'risk_scan') NOT NULL;

INSERT INTO `fines` (`violation_type`, `amount`, `is_active`, `updated_by`) VALUES
('Over Speeding', 1500, TRUE, 'system'),
('No Seatbelt', 800, TRUE, 'system'),
('Drunk Driving', 5000, TRUE, 'system'),
('Wrong Parking', 300, TRUE, 'system'),
('Signal Jump', 1000, TRUE, 'system'),
('No Helmet', 500, TRUE, 'system')
ON DUPLICATE KEY UPDATE `amount` = VALUES(`amount`), `is_active` = TRUE;
