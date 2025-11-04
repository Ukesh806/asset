-- Add quantity column to assets table
ALTER TABLE assets ADD COLUMN quantity INT DEFAULT 1 NOT NULL;

-- Verify the column was added
DESCRIBE assets;
