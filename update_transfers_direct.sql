UPDATE transfers SET asset_id = 6 WHERE asset_id IS NULL;
SELECT t.transfer_id, t.asset_id, a.name as asset_name 
FROM transfers t 
LEFT JOIN assets a ON t.asset_id = a.id 
ORDER BY t.id DESC LIMIT 5;
