const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

console.log('Connecting to database...');

db.connect((err) => {
    if (err) {
        console.error('Database connection failed:', err);
        return;
    }
    
    console.log('Connected to database');
    
    // Check categories
    db.query('SELECT * FROM categories', (err, categories) => {
        if (err) {
            console.error('Error fetching categories:', err);
        } else {
            console.log('\n=== CATEGORIES ===');
            console.log('Total categories:', categories.length);
            categories.forEach(cat => console.log(`ID: ${cat.id}, Name: ${cat.name}`));
        }
        
        // Check assets
        db.query('SELECT id, name, category_id, image_url FROM assets', (err, assets) => {
            if (err) {
                console.error('Error fetching assets:', err);
            } else {
                console.log('\n=== ASSETS ===');
                console.log('Total assets:', assets.length);
                assets.forEach(asset => console.log(`ID: ${asset.id}, Name: ${asset.name}, Category ID: ${asset.category_id}, Image: ${asset.image_url}`));
            }
            
            // Check assets with category names
            const query = `
                SELECT a.id, a.name, a.category_id, c.name as category_name, a.image_url
                FROM assets a
                LEFT JOIN categories c ON a.category_id = c.id
                LIMIT 5
            `;
            
            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in JOIN query:', err);
                } else {
                    console.log('\n=== ASSETS WITH CATEGORIES ===');
                    results.forEach(asset => {
                        console.log(`Asset: ${asset.name}, Category ID: ${asset.category_id}, Category Name: ${asset.category_name}, Image: ${asset.image_url}`);
                    });
                }
                
                db.end();
            });
        });
    });
});
