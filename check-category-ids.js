const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function checkCategoryIds() {
    try {
        console.log('Current category IDs:');
        const [categories] = await db.promise().query('SELECT id, name FROM categories ORDER BY id');
        categories.forEach(cat => {
            console.log(`ID: ${cat.id}, Name: ${cat.name}`);
        });
        
        console.log('\nAssets using these category IDs:');
        const [assets] = await db.promise().query('SELECT category_id, COUNT(*) as count FROM assets WHERE category_id IS NOT NULL GROUP BY category_id ORDER BY category_id');
        assets.forEach(asset => {
            console.log(`Category ID: ${asset.category_id}, Assets: ${asset.count}`);
        });
        
    } catch (error) {
        console.error('Error:', error);
    } finally {
        db.end();
    }
}

checkCategoryIds();
