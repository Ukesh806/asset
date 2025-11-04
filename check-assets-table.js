const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function checkAssetsTable() {
    try {
        console.log('Checking assets table structure...');
        
        // Get all columns in assets table
        const [columns] = await db.promise().query(`
            SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = 'asset_management' 
            AND TABLE_NAME = 'assets'
            ORDER BY ORDINAL_POSITION
        `);
        
        console.log('Assets table columns:');
        columns.forEach(col => {
            console.log(`- ${col.COLUMN_NAME}: ${col.DATA_TYPE} (${col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL'}) Default: ${col.COLUMN_DEFAULT || 'None'}`);
        });
        
        // Check if quantity column exists
        const quantityColumn = columns.find(col => col.COLUMN_NAME === 'quantity');
        if (!quantityColumn) {
            console.log('\nQuantity column is missing! Adding it now...');
            
            await db.promise().query(`
                ALTER TABLE assets 
                ADD COLUMN quantity INT DEFAULT 1 NOT NULL
            `);
            
            console.log('Quantity column added successfully');
        } else {
            console.log('\nQuantity column exists:', quantityColumn);
        }
        
    } catch (error) {
        console.error('Error checking assets table:', error);
    } finally {
        db.end();
    }
}

checkAssetsTable();
