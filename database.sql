-- Create database if not exists
CREATE DATABASE IF NOT EXISTS asset_management;
USE asset_management;

-- Create departments table
CREATE TABLE IF NOT EXISTS departments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    branch_id INT
);

-- Create branches table
CREATE TABLE IF NOT EXISTS branches (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL
);

-- Add foreign key to departments after branches table is created
ALTER TABLE departments
ADD FOREIGN KEY (branch_id) REFERENCES branches(id);

-- Create employees table
CREATE TABLE IF NOT EXISTS employees (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user', 'manager') NOT NULL DEFAULT 'user',
    department_id INT,
    branch_id INT,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (branch_id) REFERENCES branches(id)
);

-- Insert some sample data
INSERT INTO branches (name) VALUES 
    ('Main Branch'),
    ('North Branch'),
    ('South Branch');

INSERT INTO departments (name, branch_id) VALUES 
    ('IT', 1),
    ('HR', 1),
    ('Finance', 1),
    ('Operations', 2),
    ('Sales', 3);

-- Insert a sample admin user (password: admin123)
INSERT INTO employees (name, password, role, department_id, branch_id) VALUES 
    ('admin', '$2b$10$8K1p/a4P37kQGQGzTWoJUuGZxHDPB5PrToCZZJxHkQ5.YZ7.7jHxO', 'admin', 1, 1);
