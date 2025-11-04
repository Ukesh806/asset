// Direct fix for categories and images using CommonJS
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
    
    // Step 1: Create categories if they don't exist
    const createCategories = `
        INSERT IGNORE INTO categories (name, description) VALUES 
        ('Electronics', 'Electronic devices and equipment'),
        ('Furniture', 'Office and workplace furniture'),
        ('Hardware', 'Hardware equipment and tools'),
        ('Software', 'Software licenses and applications'),
        ('Vehicles', 'Company vehicles and transportation')
    `;
    
    db.query(createCategories, (err, result) => {
        if (err) {
            console.error('Error creating categories:', err);
        } else {
            console.log('Categories created/verified');
        }
        
        // Step 2: Update assets without category_id
        const updateAssets = `
            UPDATE assets 
            SET category_id = CASE 
                WHEN (name LIKE '%laptop%' OR name LIKE '%computer%' OR name LIKE '%monitor%') THEN 1
                WHEN (name LIKE '%desk%' OR name LIKE '%chair%' OR name LIKE '%furniture%') THEN 2
                WHEN (name LIKE '%hardware%' OR name LIKE '%tool%') THEN 3
                WHEN (name LIKE '%software%' OR name LIKE '%license%') THEN 4
                ELSE 1
            END
            WHERE category_id IS NULL
        `;
        
        db.query(updateAssets, (err, result) => {
            if (err) {
                console.error('Error updating assets:', err);
            } else {
                console.log('Assets updated with categories:', result.affectedRows);
            }
            
            // Step 3: Verify the fix
            const verifyQuery = `
                SELECT a.id, a.name, a.category_id, c.name as category_name, a.image_url
                FROM assets a
                LEFT JOIN categories c ON a.category_id = c.id
                LIMIT 5
            `;
            
            db.query(verifyQuery, (err, results) => {
                if (err) {
                    console.error('Error verifying fix:', err);
                } else {
                    console.log('\n=== VERIFICATION RESULTS ===');
                    results.forEach(asset => {
                        console.log(`Asset: ${asset.name}, Category: ${asset.category_name || 'NULL'}, Image: ${asset.image_url || 'NULL'}`);
                    });
                }
                
                db.end();
                console.log('\nDatabase fix completed');
            });
        });
    });
});
