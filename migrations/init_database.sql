-- Create database
DROP DATABASE IF EXISTS asset_management;
CREATE DATABASE asset_management;
USE asset_management;

-- Create branches table
CREATE TABLE branches (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    location VARCHAR(255),
    contact_number VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create departments table
CREATE TABLE departments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    branch_id INT,
    head_of_department VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create employees table with login credentials
CREATE TABLE employees (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(100) UNIQUE,
    password VARCHAR(255),
    role ENUM('admin', 'user') DEFAULT 'user',
    department_id INT,
    branch_id INT,
    position VARCHAR(100),
    email VARCHAR(100),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create login history table
CREATE TABLE login_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT NOT NULL,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('success', 'failed') NOT NULL
);

-- Insert initial data
INSERT INTO branches (name) VALUES ('Main Branch');

INSERT INTO departments (name, branch_id) 
SELECT 'IT Department', id FROM branches WHERE name = 'Main Branch';

INSERT INTO employees (name, username, password, role, position, department_id) 
SELECT 'Admin User', 'admin', 'admin123', 'admin', 'System Administrator', id 
FROM departments WHERE name = 'IT Department';

-- Add foreign key constraints
ALTER TABLE departments
ADD FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;

ALTER TABLE employees
ADD FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
ADD FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;

ALTER TABLE login_history
ADD FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE;
