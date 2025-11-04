import mysql from 'mysql2/promise';

async function fixData() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'Uki@12345',
        database: 'asset_management'
    });

    try {
        console.log('Connected to database');

        // Check and create categories if they don't exist
        const [categories] = await connection.execute('SELECT COUNT(*) as count FROM categories');
        console.log('Categories count:', categories[0].count);

        if (categories[0].count === 0) {
            console.log('Inserting sample categories...');
            await connection.execute(`
                INSERT INTO categories (name, description) VALUES 
                ('Electronics', 'Electronic devices and equipment'),
                ('Furniture', 'Office and workplace furniture'),
                ('Hardware', 'Hardware equipment and tools'),
                ('Software', 'Software licenses and applications'),
                ('Vehicles', 'Company vehicles and transportation')
            `);
            console.log('Categories inserted');
        }

        // Check assets and update them with category_id if needed
        const [assets] = await connection.execute('SELECT * FROM assets WHERE category_id IS NULL LIMIT 5');
        console.log('Assets without category:', assets.length);

        if (assets.length > 0) {
            console.log('Updating assets with categories...');
            for (const asset of assets) {
                // Assign category based on asset type or name
                let categoryId = 1; // Default to Electronics
                if (asset.name && asset.name.toLowerCase().includes('desk')) categoryId = 2; // Furniture
                if (asset.name && asset.name.toLowerCase().includes('laptop')) categoryId = 1; // Electronics
                if (asset.name && asset.name.toLowerCase().includes('software')) categoryId = 4; // Software
                
                await connection.execute('UPDATE assets SET category_id = ? WHERE id = ?', [categoryId, asset.id]);
                console.log(`Updated asset ${asset.name} with category_id ${categoryId}`);
            }
        }

        // Check final result
        const [finalCheck] = await connection.execute(`
            SELECT a.id, a.name, a.category_id, c.name as category_name, a.image_url
            FROM assets a
            LEFT JOIN categories c ON a.category_id = c.id
            LIMIT 5
        `);
        
        console.log('\n=== FINAL CHECK ===');
        finalCheck.forEach(asset => {
            console.log(`Asset: ${asset.name}, Category: ${asset.category_name || 'NULL'}, Image: ${asset.image_url || 'NULL'}`);
        });

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await connection.end();
    }
}

fixData();
