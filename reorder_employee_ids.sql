-- Create temporary table
CREATE TABLE temp_employees LIKE employees;

-- Copy data to temp table
INSERT INTO temp_employees 
SELECT * FROM employees ORDER BY id;

-- Drop foreign key constraints
ALTER TABLE users DROP FOREIGN KEY users_ibfk_1;

-- Truncate original table
TRUNCATE TABLE employees;

-- Reset auto increment
ALTER TABLE employees AUTO_INCREMENT = 1;

-- Copy data back with new IDs
INSERT INTO employees (name, department_id, branch_id)
SELECT name, department_id, branch_id
FROM temp_employees
ORDER BY id;

-- Update users table with new employee IDs
UPDATE users u
JOIN (
    SELECT new.id as new_id, 
           @row_number:=@row_number+1 as old_id
    FROM employees new, 
         (SELECT @row_number:=0) r
    ORDER BY new.id
) id_map ON u.employee_id = id_map.old_id
SET u.employee_id = id_map.new_id;

-- Recreate foreign key constraint
ALTER TABLE users
ADD CONSTRAINT users_ibfk_1
FOREIGN KEY (employee_id) REFERENCES employees(id);

-- Drop temp table
DROP TABLE temp_employees;
