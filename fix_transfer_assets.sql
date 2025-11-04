USE asset_management;

-- Check current transfers and their asset_id values
SELECT 'CURRENT TRANSFERS:' as info;
SELECT id, transfer_id, asset_id FROM transfers ORDER BY id DESC;

-- Update the existing transfers to have valid asset_id values
UPDATE transfers SET asset_id = 1 WHERE transfer_id = 'TRF-1756881710535';
UPDATE transfers SET asset_id = 2 WHERE transfer_id = 'TRF-1756882067817';

-- Verify the updates
SELECT 'UPDATED TRANSFERS:' as info;
SELECT 
    t.id,
    t.transfer_id,
    t.asset_id,
    a.name as asset_name,
    a.type as asset_type
FROM transfers t
LEFT JOIN assets a ON t.asset_id = a.id
ORDER BY t.id DESC;
