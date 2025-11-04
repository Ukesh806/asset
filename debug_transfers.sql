USE asset_management;

-- Check what assets exist
SELECT 'ASSETS:' as info;
SELECT id, name, type FROM assets ORDER BY id;

-- Check what transfers exist and their asset references
SELECT 'TRANSFERS:' as info;
SELECT id, transfer_id, asset_id FROM transfers ORDER BY id;

-- Check the JOIN result that the API uses
SELECT 'TRANSFER-ASSET JOIN:' as info;
SELECT 
    t.id,
    t.transfer_id,
    t.asset_id,
    a.id as actual_asset_id,
    a.name as asset_name,
    CASE 
        WHEN a.name IS NULL THEN 'ASSET NOT FOUND'
        ELSE a.name 
    END as display_name
FROM transfers t
LEFT JOIN assets a ON t.asset_id = a.id
ORDER BY t.id;
