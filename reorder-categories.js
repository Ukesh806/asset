const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function reorderCategories() {
    console.log('Starting category ID reordering...');
    
    try {
        await db.promise().connect();
        console.log('Connected to database');
        
        // Step 1: Get current categories
        const [categories] = await db.promise().query('SELECT * FROM categories ORDER BY name');
        console.log('Current categories:', categories.map(c => `ID: ${c.id}, Name: ${c.name}`));
        
        // Step 2: Disable foreign key checks
        await db.promise().query('SET FOREIGN_KEY_CHECKS=0');
        
        // Step 3: Create a temporary mapping for the desired order
        const desiredOrder = [
            { name: 'Electronics', newId: 1 },
            { name: 'Furniture', newId: 2 },
            { name: 'Hardware', newId: 3 },
            { name: 'software', newId: 4 }
        ];
        
        // Step 4: Update category IDs to temporary values first (to avoid conflicts)
        for (let i = 0; i < desiredOrder.length; i++) {
            const category = categories.find(c => c.name === desiredOrder[i].name);
            if (category) {
                const tempId = 1000 + desiredOrder[i].newId;
                await db.promise().query('UPDATE categories SET id = ? WHERE id = ?', [tempId, category.id]);
                console.log(`Updated ${category.name} from ID ${category.id} to temp ID ${tempId}`);
            }
        }
        
        // Step 5: Update assets table to use temporary IDs
        for (let i = 0; i < desiredOrder.length; i++) {
            const category = categories.find(c => c.name === desiredOrder[i].name);
            if (category) {
                const tempId = 1000 + desiredOrder[i].newId;
                await db.promise().query('UPDATE assets SET category_id = ? WHERE category_id = ?', [tempId, category.id]);
            }
        }
        
        // Step 6: Now update to final IDs
        for (let i = 0; i < desiredOrder.length; i++) {
            const tempId = 1000 + desiredOrder[i].newId;
            const finalId = desiredOrder[i].newId;
            await db.promise().query('UPDATE categories SET id = ? WHERE id = ?', [finalId, tempId]);
            await db.promise().query('UPDATE assets SET category_id = ? WHERE category_id = ?', [finalId, tempId]);
            console.log(`Set ${desiredOrder[i].name} to final ID ${finalId}`);
        }
        
        // Step 7: Reset AUTO_INCREMENT
        await db.promise().query('ALTER TABLE categories AUTO_INCREMENT = 5');
        
        // Step 8: Re-enable foreign key checks
        await db.promise().query('SET FOREIGN_KEY_CHECKS=1');
        
        // Step 9: Verify the result
        const [finalCategories] = await db.promise().query('SELECT * FROM categories ORDER BY id');
        console.log('\n=== FINAL RESULT ===');
        finalCategories.forEach(cat => {
            console.log(`ID: ${cat.id} - ${cat.name}`);
        });
        
        // Check assets are still properly linked
        const [assetCheck] = await db.promise().query(`
            SELECT a.name, c.name as category_name 
            FROM assets a 
            LEFT JOIN categories c ON a.category_id = c.id 
            LIMIT 5
        `);
        console.log('\n=== ASSET VERIFICATION ===');
        assetCheck.forEach(asset => {
            console.log(`${asset.name} -> ${asset.category_name}`);
        });
        
    } catch (error) {
        console.error('Error:', error);
    } finally {
        db.end();
        console.log('Database connection closed');
    }
}

reorderCategories();
