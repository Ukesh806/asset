USE asset_management;

-- Check current transfers and their asset relationships
SELECT 
    t.id as transfer_id,
    t.asset_id,
    a.id as actual_asset_id,
    a.name as asset_name,
    t.transfer_date,
    t.status
FROM transfers t
LEFT JOIN assets a ON t.asset_id = a.id;

-- Check if assets table has data
SELECT COUNT(*) as asset_count FROM assets;
SELECT id, name, type FROM assets LIMIT 5;

-- Check if transfers table has data
SELECT COUNT(*) as transfer_count FROM transfers;
SELECT id, transfer_id, asset_id FROM transfers LIMIT 5;
