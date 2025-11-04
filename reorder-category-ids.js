const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function reorderCategoryIds() {
    try {
        console.log('Starting category ID reordering...');
        
        // Get current categories ordered by name
        const [categories] = await db.promise().query('SELECT id, name FROM categories ORDER BY name');
        console.log('Current categories:', categories);
        
        if (categories.length === 0) {
            console.log('No categories found');
            return;
        }
        
        // Start transaction
        await db.promise().query('START TRANSACTION');
        
        // Step 1: Move all category IDs to temporary high values to avoid conflicts
        console.log('Step 1: Moving to temporary IDs...');
        for (let i = 0; i < categories.length; i++) {
            const tempId = 1000 + i;
            const oldId = categories[i].id;
            
            // Update assets first
            await db.promise().query('UPDATE assets SET category_id = ? WHERE category_id = ?', [tempId, oldId]);
            console.log(`Updated assets: category_id ${oldId} -> ${tempId}`);
            
            // Update categories
            await db.promise().query('UPDATE categories SET id = ? WHERE id = ?', [tempId, oldId]);
            console.log(`Updated category: id ${oldId} -> ${tempId}`);
        }
        
        // Step 2: Assign new sequential IDs (1, 2, 3, ...)
        console.log('Step 2: Assigning sequential IDs...');
        for (let i = 0; i < categories.length; i++) {
            const newId = i + 1;
            const tempId = 1000 + i;
            
            // Update assets first
            await db.promise().query('UPDATE assets SET category_id = ? WHERE category_id = ?', [newId, tempId]);
            console.log(`Updated assets: category_id ${tempId} -> ${newId}`);
            
            // Update categories
            await db.promise().query('UPDATE categories SET id = ? WHERE id = ?', [newId, tempId]);
            console.log(`Updated category: id ${tempId} -> ${newId} (${categories[i].name})`);
        }
        
        // Step 3: Reset AUTO_INCREMENT
        const nextId = categories.length + 1;
        await db.promise().query(`ALTER TABLE categories AUTO_INCREMENT = ${nextId}`);
        console.log(`Reset AUTO_INCREMENT to ${nextId}`);
        
        // Commit transaction
        await db.promise().query('COMMIT');
        console.log('Transaction committed successfully');
        
        // Verify results
        console.log('\nVerifying results:');
        const [newCategories] = await db.promise().query('SELECT id, name FROM categories ORDER BY id');
        newCategories.forEach(cat => {
            console.log(`ID: ${cat.id}, Name: ${cat.name}`);
        });
        
        const [assetCounts] = await db.promise().query('SELECT category_id, COUNT(*) as count FROM assets WHERE category_id IS NOT NULL GROUP BY category_id ORDER BY category_id');
        console.log('\nAsset counts by category:');
        assetCounts.forEach(asset => {
            console.log(`Category ID: ${asset.category_id}, Assets: ${asset.count}`);
        });
        
    } catch (error) {
        console.error('Error occurred, rolling back:', error);
        await db.promise().query('ROLLBACK');
        throw error;
    } finally {
        db.end();
    }
}

reorderCategoryIds().catch(console.error);
