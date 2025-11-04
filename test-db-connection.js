const mysql = require('mysql2');

// Test database connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function testConnection() {
    try {
        console.log('Testing database connection...');
        
        // Test connection
        await new Promise((resolve, reject) => {
            db.connect((err) => {
                if (err) reject(err);
                else resolve();
            });
        });
        console.log('✓ Database connected successfully');

        // Test categories table
        const [categories] = await db.promise().query('SELECT * FROM categories LIMIT 5');
        console.log('✓ Categories table accessible:', categories.length, 'records');

        // Test departments table
        const [departments] = await db.promise().query('SELECT * FROM departments LIMIT 5');
        console.log('✓ Departments table accessible:', departments.length, 'records');

        // Test branches table
        const [branches] = await db.promise().query('SELECT * FROM branches LIMIT 5');
        console.log('✓ Branches table accessible:', branches.length, 'records');

        // Test assets table structure
        const [assetColumns] = await db.promise().query('DESCRIBE assets');
        console.log('✓ Assets table structure:');
        assetColumns.forEach(col => {
            console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? '(NOT NULL)' : ''}`);
        });

        // Test asset insertion with sample data
        const testAsset = {
            name: 'Test Laptop',
            category_id: 1,
            quantity: 1,
            model_name: 'HP Test',
            status: 'Available',
            purchase_date: '2025-08-01',
            purchase_cost: 450000,
            department_id: 1,
            branch_id: 4
        };

        console.log('\nTesting asset insertion with data:', testAsset);

        const query = `
            INSERT INTO assets (name, category_id, quantity, model_name, status, purchase_date, purchase_cost, department_id, branch_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            testAsset.name,
            testAsset.category_id,
            testAsset.quantity,
            testAsset.model_name,
            testAsset.status,
            testAsset.purchase_date,
            testAsset.purchase_cost,
            testAsset.department_id,
            testAsset.branch_id
        ];

        const [result] = await db.promise().query(query, values);
        console.log('✓ Test asset created successfully with ID:', result.insertId);

        // Clean up test asset
        await db.promise().query('DELETE FROM assets WHERE id = ?', [result.insertId]);
        console.log('✓ Test asset cleaned up');

    } catch (error) {
        console.error('❌ Database test failed:');
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        console.error('SQL State:', error.sqlState);
        console.error('SQL Message:', error.sqlMessage);
        
        if (error.code === 'ER_NO_SUCH_TABLE') {
            console.log('\n🔧 Missing table detected. Run the main app.js to create tables.');
        } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            console.log('\n🔧 Foreign key constraint violation. Check if referenced records exist.');
        }
    } finally {
        db.end();
        console.log('\nDatabase connection closed.');
    }
}

testConnection();
