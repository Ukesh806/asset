const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

// Update the specific transfers to have valid asset_id values
db.query('UPDATE transfers SET asset_id = 1 WHERE transfer_id = ?', ['TRF-1756881710535'], (err, result) => {
    if (err) {
        console.error('Error updating first transfer:', err);
    } else {
        console.log('Updated first transfer:', result.affectedRows, 'rows affected');
    }
    
    db.query('UPDATE transfers SET asset_id = 2 WHERE transfer_id = ?', ['TRF-1756882067817'], (err, result) => {
        if (err) {
            console.error('Error updating second transfer:', err);
        } else {
            console.log('Updated second transfer:', result.affectedRows, 'rows affected');
        }
        
        // Verify the updates
        db.query(`SELECT t.transfer_id, t.asset_id, a.name as asset_name 
                  FROM transfers t 
                  LEFT JOIN assets a ON t.asset_id = a.id 
                  WHERE t.transfer_id IN (?, ?)`, 
                 ['TRF-1756881710535', 'TRF-1756882067817'], 
                 (err, results) => {
            if (err) {
                console.error('Error verifying updates:', err);
            } else {
                console.log('Verification results:', results);
            }
            db.end();
        });
    });
});
