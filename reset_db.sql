DROP DATABASE IF EXISTS asset_management;
CREATE DATABASE asset_management;
USE asset_management;

CREATE TABLE IF NOT EXISTS departments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS employees (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    department_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    employee_id INT,
    role VARCHAR(20) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- Create admin employee
INSERT INTO departments (name) VALUES ('Administration');
SET @admin_dept_id = LAST_INSERT_ID();

INSERT INTO employees (name, email, department_id) 
VALUES ('Admin User', 'admin@example.com', @admin_dept_id);
SET @admin_emp_id = LAST_INSERT_ID();

-- Create admin user
INSERT INTO users (username, password, employee_id, role)
VALUES ('admin', 'admin123', @admin_emp_id, 'admin');
