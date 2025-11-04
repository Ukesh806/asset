-- Create login_history table to track successful logins
CREATE TABLE IF NOT EXISTS login_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT,
    username VARCHAR(50) NOT NULL,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- Add index for better performance
CREATE INDEX idx_login_history_employee ON login_history(employee_id);
CREATE INDEX idx_login_history_time ON login_history(login_time);

-- Verify table creation
DESCRIBE login_history;
