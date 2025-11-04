USE asset_management;

-- Drop existing login_history table if it exists
DROP TABLE IF EXISTS login_history;

-- Create new login_history table with username
CREATE TABLE IF NOT EXISTS login_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(100) NOT NULL,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
