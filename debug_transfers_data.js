const mysql = require('mysql2/promise');

async function debugTransfers() {
    try {
        const db = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'Uki@12345',
            database: 'asset_management'
        });

        console.log('=== CHECKING TRANSFERS ===');
        const [transfers] = await db.query(`
            SELECT t.id, t.transfer_id, t.asset_id, a.name as asset_name 
            FROM transfers t 
            LEFT JOIN assets a ON t.asset_id = a.id 
            ORDER BY t.id DESC LIMIT 5
        `);
        console.log('Recent transfers:', JSON.stringify(transfers, null, 2));

        console.log('\n=== CHECKING ASSET 6 ===');
        const [assets] = await db.query('SELECT id, name, type FROM assets WHERE id = 6');
        console.log('Asset 6:', JSON.stringify(assets, null, 2));

        console.log('\n=== UPDATING TRANSFERS WITH ASSET 6 ===');
        // Update recent transfers to use asset 6
        const [updateResult] = await db.query(`
            UPDATE transfers 
            SET asset_id = 6 
            WHERE asset_id IS NULL 
            ORDER BY id DESC 
            LIMIT 2
        `);
        console.log('Update result:', updateResult);

        console.log('\n=== VERIFYING UPDATES ===');
        const [updatedTransfers] = await db.query(`
            SELECT t.id, t.transfer_id, t.asset_id, a.name as asset_name 
            FROM transfers t 
            LEFT JOIN assets a ON t.asset_id = a.id 
            ORDER BY t.id DESC LIMIT 5
        `);
        console.log('Updated transfers:', JSON.stringify(updatedTransfers, null, 2));

        await db.end();
    } catch (error) {
        console.error('Error:', error);
    }
}

debugTransfers();
