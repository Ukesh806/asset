USE asset_management;

-- Create admin employee if not exists
INSERT INTO employees (name, email, position) 
VALUES ('Admin User', 'admin@example.com', 'Administrator')
ON DUPLICATE KEY UPDATE id=id;

-- Get the admin employee ID
SET @admin_id = (SELECT id FROM employees WHERE email = 'admin@example.com' LIMIT 1);

-- Create admin user with hashed password (password: admin123)
INSERT INTO users (username, password, employee_id, role)
VALUES ('admin', 'admin123', @admin_id, 'admin')
ON DUPLICATE KEY UPDATE password='admin123';
