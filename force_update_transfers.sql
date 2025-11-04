USE asset_management;

-- Force update the specific transfers from the screenshot
UPDATE transfers 
SET asset_id = CASE 
    WHEN transfer_id = 'TRF-1756881710535' THEN 1
    WHEN transfer_id = 'TRF-1756882067817' THEN 2
    ELSE asset_id
END
WHERE transfer_id IN ('TRF-1756881710535', 'TRF-1756882067817');

-- Verify the update worked
SELECT 
    t.transfer_id,
    t.asset_id,
    a.name as asset_name,
    a.type as asset_type
FROM transfers t
LEFT JOIN assets a ON t.asset_id = a.id
WHERE t.transfer_id IN ('TRF-1756881710535', 'TRF-1756882067817');
