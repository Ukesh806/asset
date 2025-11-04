const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

// Initialize categories and fix asset data
function initializeData() {
    console.log('Initializing categories and fixing asset data...');
    
    // Create categories table and insert data
    const queries = [
        `CREATE TABLE IF NOT EXISTS categories (
            id INT PRIMARY KEY AUTO_INCREMENT,
            name VARCHAR(100) NOT NULL UNIQUE,
            description TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `INSERT IGNORE INTO categories (name, description) VALUES 
        ('Electronics', 'Electronic devices and equipment'),
        ('Furniture', 'Office and workplace furniture'),
        ('Hardware', 'Hardware equipment and tools'),
        ('Software', 'Software licenses and applications'),
        ('Vehicles', 'Company vehicles and transportation')`,
        
        `UPDATE assets SET category_id = 1 WHERE category_id IS NULL`,
        
        `INSERT IGNORE INTO assets (name, category_id, status, quantity) VALUES 
        ('Sample Laptop', 1, 'Available', 1),
        ('Office Desk', 2, 'Available', 1),
        ('Printer', 1, 'Available', 1)`
    ];
    
    let completed = 0;
    queries.forEach((query, index) => {
        db.query(query, (err, result) => {
            if (err) {
                console.error(`Query ${index + 1} error:`, err.message);
            } else {
                console.log(`Query ${index + 1} completed`);
            }
            
            completed++;
            if (completed === queries.length) {
                // Verify the data
                db.query(`
                    SELECT a.id, a.name, a.category_id, c.name as category_name, a.image_url
                    FROM assets a
                    LEFT JOIN categories c ON a.category_id = c.id
                    LIMIT 5
                `, (err, results) => {
                    if (err) {
                        console.error('Verification error:', err);
                    } else {
                        console.log('\n=== VERIFICATION ===');
                        results.forEach(asset => {
                            console.log(`${asset.name} -> Category: ${asset.category_name || 'NULL'}, Image: ${asset.image_url || 'NULL'}`);
                        });
                    }
                    db.end();
                });
            }
        });
    });
}

db.connect((err) => {
    if (err) {
        console.error('Database connection failed:', err);
        return;
    }
    console.log('Connected to database');
    initializeData();
});
