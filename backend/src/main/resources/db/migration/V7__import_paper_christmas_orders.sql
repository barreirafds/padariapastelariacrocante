-- Paper Christmas orders are imported at runtime by PaperOrderImporter
-- (classpath:import/paper-orders.json) to avoid duplicated SQL for Sonar.
-- This migration only extends the seasonal window through Boxing Day.

UPDATE business_settings
SET seasonal_end_day = 26
WHERE id = 1;
