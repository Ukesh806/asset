-- Add login credentials to employees table
ALTER TABLE employees
ADD COLUMN username VARCHAR(100) UNIQUE,
ADD COLUMN password VARCHAR(255),
ADD COLUMN role ENUM('admin', 'user') DEFAULT 'user';

-- Create a default admin user
INSERT INTO employees (name, username, password, role, position)
VALUES ('Admin User', 'admin', 'admin123', 'admin', 'System Administrator')
ON DUPLICATE KEY UPDATE id=id;

-- Create login history table if it doesn't exist
CREATE TABLE IF NOT EXISTS login_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT NOT NULL,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('success', 'failed') NOT NULL,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);
