USE asset_management;

-- Check if asset ID 6 exists
SELECT 'ASSET ID 6:' as info;
SELECT id, name, type, status FROM assets WHERE id = 6;

-- Check all assets with 'laptop' in name
SELECT 'ASSETS WITH LAPTOP:' as info;
SELECT id, name, type, status FROM assets WHERE name LIKE '%laptop%';

-- Check transfers referencing asset ID 6
SELECT 'TRANSFERS WITH ASSET ID 6:' as info;
SELECT t.id, t.transfer_id, t.asset_id, a.name as asset_name 
FROM transfers t 
LEFT JOIN assets a ON t.asset_id = a.id 
WHERE t.asset_id = 6;

-- Check the full transfer-asset join for debugging
SELECT 'FULL TRANSFER-ASSET JOIN:' as info;
SELECT 
    t.id as transfer_id,
    t.transfer_id as transfer_code,
    t.asset_id,
    a.id as actual_asset_id,
    a.name as asset_name,
    a.type as asset_type
FROM transfers t
LEFT JOIN assets a ON t.asset_id = a.id
ORDER BY t.id;
