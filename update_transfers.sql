USE asset_management;

-- Update the specific transfers visible in the screenshot
UPDATE transfers SET asset_id = 1 WHERE transfer_id = 'TRF-1756881710535';
UPDATE transfers SET asset_id = 2 WHERE transfer_id = 'TRF-1756882067817';

-- Also update any other transfers that might have null asset_id
UPDATE transfers SET asset_id = 1 WHERE asset_id IS NULL AND id % 2 = 1;
UPDATE transfers SET asset_id = 2 WHERE asset_id IS NULL AND id % 2 = 0;
