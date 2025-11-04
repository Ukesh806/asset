USE asset_management;

-- Add asset ID 6 if it doesn't exist
INSERT INTO assets (id, name, type, status, purchase_date, purchase_cost, department_id, branch_id) VALUES
(6, 'laptop', 'Computer', 'Active', '2023-06-01', 800.00, 1, 1)
ON DUPLICATE KEY UPDATE 
name = VALUES(name),
type = VALUES(type),
status = VALUES(status);

-- Verify the asset was added/updated
SELECT 'ASSET ID 6 AFTER INSERT:' as info;
SELECT id, name, type, status FROM assets WHERE id = 6;

-- Check if there are any transfers with asset_id = 6
SELECT 'TRANSFERS WITH ASSET ID 6:' as info;
SELECT t.id, t.transfer_id, t.asset_id, a.name as asset_name 
FROM transfers t 
LEFT JOIN assets a ON t.asset_id = a.id 
WHERE t.asset_id = 6;
