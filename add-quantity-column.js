const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function addQuantityColumn() {
    try {
        console.log('Checking if quantity column exists...');
        
        // Check if quantity column already exists
        const [columns] = await db.promise().query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = 'asset_management' 
            AND TABLE_NAME = 'assets' 
            AND COLUMN_NAME = 'quantity'
        `);
        
        if (columns.length > 0) {
            console.log('Quantity column already exists');
            return;
        }
        
        console.log('Adding quantity column to assets table...');
        
        // Add quantity column
        await db.promise().query(`
            ALTER TABLE assets 
            ADD COLUMN quantity INT DEFAULT 1 NOT NULL
        `);
        
        console.log('Quantity column added successfully');
        
        // Verify the column was added
        const [newColumns] = await db.promise().query(`
            SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = 'asset_management' 
            AND TABLE_NAME = 'assets' 
            AND COLUMN_NAME = 'quantity'
        `);
        
        if (newColumns.length > 0) {
            console.log('Verification successful:', newColumns[0]);
        }
        
    } catch (error) {
        console.error('Error adding quantity column:', error);
    } finally {
        db.end();
    }
}

addQuantityColumn();
