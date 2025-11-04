const mysql = require('mysql2/promise');

async function reorderDepartments() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'Uki@12345',
        database: 'asset_management'
    });

    try {
        // First, get all departments ordered by name
        const [departments] = await connection.query('SELECT id, name FROM departments ORDER BY name');
        
        // Create a temporary table to store the new order
        await connection.query(`
            CREATE TEMPORARY TABLE temp_departments (
                old_id INT,
                name VARCHAR(100),
                new_id INT AUTO_INCREMENT,
                PRIMARY KEY (new_id)
            )
        `);

        // Insert departments into temp table
        for (const dept of departments) {
            await connection.query(
                'INSERT INTO temp_departments (old_id, name) VALUES (?, ?)',
                [dept.id, dept.name]
            );
        }

        // Get the mapping of old IDs to new IDs
        const [tempDepartments] = await connection.query('SELECT old_id, new_id FROM temp_departments ORDER BY new_id');

        // Update all tables that reference departments
        for (const dept of tempDepartments) {
            // Update employees table
            await connection.query(
                'UPDATE employees SET department_id = ? WHERE department_id = ?',
                [dept.new_id, dept.old_id]
            );

            // Update assets table
            await connection.query(
                'UPDATE assets SET department_id = ? WHERE department_id = ?',
                [dept.new_id, dept.old_id]
            );

            // Update orders table
            await connection.query(
                'UPDATE orders SET department_id = ? WHERE department_id = ?',
                [dept.new_id, dept.old_id]
            );
        }

        // Drop the departments table and recreate it
        await connection.query('DROP TABLE departments');
        await connection.query(`
            CREATE TABLE departments (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                branch_id INT,
                head_of_department VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (branch_id) REFERENCES branches(id)
            )
        `);

        // Insert departments with new IDs
        for (const dept of tempDepartments) {
            const [oldDept] = await connection.query(
                'SELECT name, branch_id, head_of_department FROM departments WHERE id = ?',
                [dept.old_id]
            );
            
            await connection.query(
                'INSERT INTO departments (id, name, branch_id, head_of_department) VALUES (?, ?, ?, ?)',
                [dept.new_id, oldDept[0].name, oldDept[0].branch_id, oldDept[0].head_of_department]
            );
        }

        console.log('Departments reordered successfully!');
    } catch (error) {
        console.error('Error reordering departments:', error);
        throw error;
    } finally {
        await connection.end();
    }
}

// Run the function
reorderDepartments().catch(console.error);
