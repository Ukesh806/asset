USE asset_management;

-- Create categories table if it doesn't exist
CREATE TABLE IF NOT EXISTS categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add password field to employees if it doesn't exist
ALTER TABLE employees
ADD COLUMN IF NOT EXISTS password VARCHAR(255),
ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'user';

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_employee_department ON employees(department_id);
CREATE INDEX IF NOT EXISTS idx_employee_branch ON employees(branch_id);
CREATE INDEX IF NOT EXISTS idx_department_branch ON departments(branch_id);
