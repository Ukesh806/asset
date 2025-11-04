const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

function fixCategoryOrder() {
    console.log('Fixing category ID order...');
    
    db.connect((err) => {
        if (err) {
            console.error('Database connection failed:', err);
            return;
        }
        
        console.log('Connected to database');
        
        // Step 1: Get current categories
        db.query('SELECT * FROM categories ORDER BY name', (err, categories) => {
            if (err) {
                console.error('Error fetching categories:', err);
                db.end();
                return;
            }
            
            console.log('Current categories:');
            categories.forEach(cat => console.log(`ID: ${cat.id} - ${cat.name}`));
            
            // Step 2: Disable foreign key checks
            db.query('SET FOREIGN_KEY_CHECKS=0', (err) => {
                if (err) {
                    console.error('Error disabling FK checks:', err);
                    db.end();
                    return;
                }
                
                // Step 3: Delete all categories and recreate with proper IDs
                db.query('DELETE FROM categories', (err) => {
                    if (err) {
                        console.error('Error deleting categories:', err);
                        db.end();
                        return;
                    }
                    
                    // Step 4: Insert categories with proper sequential IDs
                    const insertQuery = `
                        INSERT INTO categories (id, name, description) VALUES 
                        (1, 'Electronics', 'Electronic devices and equipment'),
                        (2, 'Furniture', 'Office and workplace furniture'),
                        (3, 'Hardware', 'Hardware equipment and tools'),
                        (4, 'Software', 'Software licenses and applications')
                    `;
                    
                    db.query(insertQuery, (err) => {
                        if (err) {
                            console.error('Error inserting categories:', err);
                            db.end();
                            return;
                        }
                        
                        console.log('Categories recreated with proper IDs');
                        
                        // Step 5: Update assets to use proper category IDs
                        const updateQueries = [
                            "UPDATE assets SET category_id = 1 WHERE category_id IN (9, 10) OR name LIKE '%laptop%' OR name LIKE '%computer%' OR name LIKE '%electronics%'",
                            "UPDATE assets SET category_id = 2 WHERE category_id = 10 OR name LIKE '%desk%' OR name LIKE '%chair%' OR name LIKE '%furniture%'",
                            "UPDATE assets SET category_id = 3 WHERE category_id = 1 OR name LIKE '%hardware%' OR name LIKE '%tool%'",
                            "UPDATE assets SET category_id = 4 WHERE category_id IN (2, 11) OR name LIKE '%software%' OR name LIKE '%license%'"
                        ];
                        
                        let completed = 0;
                        updateQueries.forEach((query, index) => {
                            db.query(query, (err, result) => {
                                if (err) {
                                    console.error(`Update query ${index + 1} error:`, err);
                                } else {
                                    console.log(`Update query ${index + 1} completed, affected rows: ${result.affectedRows}`);
                                }
                                
                                completed++;
                                if (completed === updateQueries.length) {
                                    // Step 6: Reset AUTO_INCREMENT and re-enable FK checks
                                    db.query('ALTER TABLE categories AUTO_INCREMENT = 5', (err) => {
                                        if (err) console.error('Error resetting AUTO_INCREMENT:', err);
                                        
                                        db.query('SET FOREIGN_KEY_CHECKS=1', (err) => {
                                            if (err) console.error('Error enabling FK checks:', err);
                                            
                                            // Step 7: Verify the result
                                            db.query('SELECT * FROM categories ORDER BY id', (err, results) => {
                                                if (err) {
                                                    console.error('Error verifying categories:', err);
                                                } else {
                                                    console.log('\n=== FINAL CATEGORIES ===');
                                                    results.forEach(cat => {
                                                        console.log(`ID: ${cat.id} - ${cat.name}`);
                                                    });
                                                }
                                                
                                                db.end();
                                                console.log('Category reordering completed');
                                            });
                                        });
                                    });
                                }
                            });
                        });
                    });
                });
            });
        });
    });
}

fixCategoryOrder();
