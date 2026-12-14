-- Optional: set up a local MySQL server. Run once as root in MySQL Workbench.
-- Replace CHANGE_ME_STRONG_PASSWORD and use the same password as DB_PASSWORD in .env.

CREATE DATABASE IF NOT EXISTS clicksy
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- If clicksy_user already exists, this line is skipped (its password stays the same).
CREATE USER IF NOT EXISTS 'clicksy_user'@'localhost' IDENTIFIED BY 'CHANGE_ME_STRONG_PASSWORD';

-- Only the clicksy database, only what the app needs (no DROP, no other databases).
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON clicksy.* TO 'clicksy_user'@'localhost';

FLUSH PRIVILEGES;

-- Check:  SHOW GRANTS FOR 'clicksy_user'@'localhost';
-- Forgot the password?  ALTER USER 'clicksy_user'@'localhost' IDENTIFIED BY 'new-password';
