USE asset_management;

-- Direct fix for the transfer asset names
UPDATE transfers SET asset_id = 1 WHERE transfer_id = 'TRF-1756881710535';
UPDATE transfers SET asset_id = 2 WHERE transfer_id = 'TRF-1756882067817';

-- Check the result
SELECT 
    t.transfer_id,
    t.asset_id,
    a.name as asset_name
FROM transfers t
LEFT JOIN assets a ON t.asset_id = a.id
WHERE t.transfer_id IN ('TRF-1756881710535', 'TRF-1756882067817');
