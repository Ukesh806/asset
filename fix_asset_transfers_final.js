const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

// Update transfers to use asset ID 6 (laptop)
db.query('UPDATE transfers SET asset_id = 6 WHERE asset_id IS NULL OR asset_id = 0', (err, result) => {
    if (err) {
        console.error('Error updating transfers:', err);
    } else {
        console.log('Updated', result.affectedRows, 'transfers with asset ID 6');
    }
    
    // Verify the update
    db.query(`SELECT t.id, t.transfer_id, t.asset_id, a.name as asset_name 
              FROM transfers t 
              LEFT JOIN assets a ON t.asset_id = a.id 
              ORDER BY t.id DESC LIMIT 5`, (err, results) => {
        if (err) {
            console.error('Error verifying:', err);
        } else {
            console.log('Updated transfers:');
            results.forEach(transfer => {
                console.log(`- ${transfer.transfer_id}: asset_id=${transfer.asset_id}, name=${transfer.asset_name}`);
            });
        }
        db.end();
    });
});
