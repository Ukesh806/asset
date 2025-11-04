const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function checkCategories() {
    try {
        await new Promise((resolve, reject) => {
            db.connect((err) => {
                if (err) reject(err);
                else resolve();
            });
        });

        console.log('Current categories in database:');
        const [categories] = await db.promise().query('SELECT * FROM categories');
        categories.forEach(cat => {
            console.log(`ID: ${cat.id}, Name: ${cat.name}`);
        });

        // Add Hardware category if it doesn't exist
        const hardwareExists = categories.find(cat => cat.name === 'Hardware');
        if (!hardwareExists) {
            await db.promise().query('INSERT INTO categories (name, description) VALUES (?, ?)', 
                ['Hardware', 'Hardware equipment and tools']);
            console.log('✅ Added Hardware category');
        } else {
            console.log('✅ Hardware category already exists');
        }

        // Show updated categories
        const [updatedCategories] = await db.promise().query('SELECT * FROM categories');
        console.log('\nUpdated categories:');
        updatedCategories.forEach(cat => {
            console.log(`ID: ${cat.id}, Name: ${cat.name}`);
        });

    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        db.end();
    }
}

checkCategories();
