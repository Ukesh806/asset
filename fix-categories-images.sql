USE asset_management;

-- First, ensure categories table exists and has data
CREATE TABLE IF NOT EXISTS categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample categories if they don't exist
INSERT IGNORE INTO categories (name, description) VALUES 
('Electronics', 'Electronic devices and equipment'),
('Furniture', 'Office and workplace furniture'),
('Hardware', 'Hardware equipment and tools'),
('Software', 'Software licenses and applications'),
('Vehicles', 'Company vehicles and transportation');

-- Check current assets without categories
SELECT 'Assets without categories:' as info;
SELECT id, name, category_id FROM assets WHERE category_id IS NULL;

-- Update assets to have proper category_id values
UPDATE assets SET category_id = 1 WHERE (name LIKE '%laptop%' OR name LIKE '%computer%' OR name LIKE '%monitor%') AND category_id IS NULL;
UPDATE assets SET category_id = 2 WHERE (name LIKE '%desk%' OR name LIKE '%chair%' OR name LIKE '%furniture%') AND category_id IS NULL;
UPDATE assets SET category_id = 3 WHERE (name LIKE '%hardware%' OR name LIKE '%tool%') AND category_id IS NULL;
UPDATE assets SET category_id = 4 WHERE (name LIKE '%software%' OR name LIKE '%license%') AND category_id IS NULL;
UPDATE assets SET category_id = 1 WHERE category_id IS NULL; -- Default remaining to Electronics

-- Verify the fix
SELECT 'Assets with categories after update:' as info;
SELECT a.id, a.name, a.category_id, c.name as category_name, a.image_url
FROM assets a
LEFT JOIN categories c ON a.category_id = c.id
LIMIT 10;
