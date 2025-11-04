USE asset_management;

-- First, let's see what invalid transfers we have
SELECT 'INVALID TRANSFERS (NULL ASSET_ID):' as info;
SELECT id, transfer_id, asset_id, transfer_date, status 
FROM transfers 
WHERE asset_id IS NULL;

-- Delete transfers with null asset_id as they are invalid
DELETE FROM transfers WHERE asset_id IS NULL;

-- Also delete transfers with asset_id that don't exist in assets table
DELETE t FROM transfers t 
LEFT JOIN assets a ON t.asset_id = a.id 
WHERE a.id IS NULL AND t.asset_id IS NOT NULL;

-- Show remaining valid transfers
SELECT 'REMAINING VALID TRANSFERS:' as info;
SELECT 
    t.id,
    t.transfer_id,
    t.asset_id,
    a.name as asset_name,
    t.transfer_date,
    t.status
FROM transfers t
LEFT JOIN assets a ON t.asset_id = a.id
ORDER BY t.id;
