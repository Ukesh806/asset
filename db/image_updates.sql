-- Add image_required column to categories table
ALTER TABLE categories
ADD COLUMN image_required BOOLEAN DEFAULT FALSE;

-- Add image_url column to assets table
ALTER TABLE assets
ADD COLUMN image_url VARCHAR(255),
ADD COLUMN branch_id INT,
ADD COLUMN department_id INT,
ADD FOREIGN KEY (branch_id) REFERENCES branches(id),
ADD FOREIGN KEY (department_id) REFERENCES departments(id);
