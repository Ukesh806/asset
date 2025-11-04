-- Ensure model and supplier_id columns exist
ALTER TABLE it_orders
ADD COLUMN IF NOT EXISTS model VARCHAR(100) AFTER asset_type,
ADD COLUMN IF NOT EXISTS supplier_id INT AFTER model,
ADD FOREIGN KEY IF NOT EXISTS (supplier_id) REFERENCES suppliers(id);

-- Update existing records where notes contain model information
UPDATE it_orders SET model = notes WHERE notes IS NOT NULL AND model IS NULL;
