const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function addHardwareCategory() {
    try {
        await new Promise((resolve, reject) => {
            db.connect((err) => {
                if (err) reject(err);
                else resolve();
            });
        });

        // Check if Hardware category exists
        const [existing] = await db.promise().query('SELECT * FROM categories WHERE name = ?', ['Hardware']);
        
        if (existing.length === 0) {
            await db.promise().query('INSERT INTO categories (name, description) VALUES (?, ?)', 
                ['Hardware', 'Hardware equipment and tools']);
            console.log('✅ Hardware category added');
        } else {
            console.log('✅ Hardware category already exists');
        }

        // Show all categories
        const [categories] = await db.promise().query('SELECT * FROM categories ORDER BY id');
        console.log('\nAvailable categories:');
        categories.forEach(cat => {
            console.log(`ID: ${cat.id}, Name: ${cat.name}`);
        });

    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        db.end();
    }
}

addHardwareCategory();
