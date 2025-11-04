import mysql from 'mysql2/promise';

async function createAndInitializeDatabase() {
    // First create connection without database to create it if needed
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'Uki@12345'
    });

    try {
        // Create database if it doesn't exist
        await connection.query('CREATE DATABASE IF NOT EXISTS asset_management');
        console.log('Database created or already exists');

        // Switch to the database
        await connection.query('USE asset_management');

        // Drop all tables if they exist (to ensure clean recreation)
        try {
            // Disable foreign key checks
            await connection.query('SET FOREIGN_KEY_CHECKS=0');

            // Drop tables in reverse order of dependencies (commented out to preserve data)
            // await connection.query('DROP TABLE IF EXISTS login_history');
            // await connection.query('DROP TABLE IF EXISTS it_orders');
            // await connection.query('DROP TABLE IF EXISTS it_assets');
            await connection.query('DROP TABLE IF EXISTS employees');
            await connection.query('DROP TABLE IF EXISTS departments');
            await connection.query('DROP TABLE IF EXISTS sub_branches');
            await connection.query('DROP TABLE IF EXISTS branches');

            // Re-enable foreign key checks
            await connection.query('SET FOREIGN_KEY_CHECKS=1');
            console.log('Existing tables dropped');
        } catch (error) {
            console.log('Error dropping tables:', error);
        }

        // Create branches table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS branches (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                location VARCHAR(255),
                contact_number VARCHAR(20),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('Branches table created');

        // Create departments table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS departments (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                branch_id INT,
                head_of_department VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (branch_id) REFERENCES branches(id)
            )
        `);
        console.log('Departments table created');

        // Create sub_branches table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS sub_branches (
                id INT PRIMARY KEY AUTO_INCREMENT,
                mainBranch VARCHAR(100) NOT NULL,
                subBranchName VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_sub_branch (mainBranch, subBranchName)
            )
        `);
        console.log('Sub_branches table created');

        // Create employees table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS employees (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                role VARCHAR(50) DEFAULT 'user',
                department_id INT,
                branch_id INT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (department_id) REFERENCES departments(id),
                FOREIGN KEY (branch_id) REFERENCES branches(id)
            )
        `);
        console.log('Employees table created');

        // Create it_assets table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS it_assets (
                id INT PRIMARY KEY AUTO_INCREMENT,
                invoice_number VARCHAR(100),
                name VARCHAR(100) NOT NULL,
                type VARCHAR(50),
                status VARCHAR(20) DEFAULT 'Available',
                branch_id INT,
                sub_branch_id INT,
                department_id INT,
                assigned_to INT,
                price DECIMAL(10,2),
                stock_type VARCHAR(20),
                purchase_date DATE,
                image_url VARCHAR(500),
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (branch_id) REFERENCES branches(id),
                FOREIGN KEY (sub_branch_id) REFERENCES sub_branches(id),
                FOREIGN KEY (department_id) REFERENCES departments(id),
                FOREIGN KEY (assigned_to) REFERENCES employees(id)
            )
        `);
        console.log('IT Assets table created');

        // Create it_orders table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS it_orders (
                id INT PRIMARY KEY AUTO_INCREMENT,
                invoice_number VARCHAR(50) NOT NULL,
                asset_name VARCHAR(100) NOT NULL,
                asset_type VARCHAR(50),
                status ENUM('Available', 'Assigned', 'In Maintenance', 'Disposed') DEFAULT 'Available',
                department_id INT,
                branch_id INT,
                sub_branch_id INT,
                assigned_to INT,
                purchase_date DATE,
                price DECIMAL(10,2),
                stock_type ENUM('Hardware', 'Software', 'Other'),
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (department_id) REFERENCES departments(id),
                FOREIGN KEY (branch_id) REFERENCES branches(id),
                FOREIGN KEY (sub_branch_id) REFERENCES sub_branches(id),
                FOREIGN KEY (assigned_to) REFERENCES employees(id)
            )
        `);
        console.log('IT Orders table created');

        // Insert sample data in correct order
        // 1. Insert branches
        try {
            await connection.query(`
                INSERT INTO branches (name, location, contact_number) VALUES
                ('Main Branch', 'Main Office', '1234567890'),
                ('North Branch', 'North Office', '2345678901')
                ON DUPLICATE KEY UPDATE
                location = VALUES(location),
                contact_number = VALUES(contact_number)
            `);
            console.log('Sample branches inserted/updated');
        } catch (err) {
            console.error('Error inserting branch data:', err);
        }

        // 2. Insert departments
        const [branchIds] = await connection.query('SELECT id FROM branches ORDER BY id');
        const mainBranchId = branchIds[0].id;
        const northBranchId = branchIds[1].id;

        await connection.query(`
            INSERT INTO departments (name, branch_id, head_of_department) VALUES
            ('IT Department', ?, 'John Doe'),
            ('HR Department', ?, 'Jane Smith'),
            ('Finance Department', ?, 'Bob Johnson')
        `, [mainBranchId, mainBranchId, northBranchId]);
        console.log('Sample departments inserted');

        // 3. Insert sub-branches
        try {
            const [mainBranch] = await connection.query('SELECT id FROM branches WHERE name = ?', ['Main Branch']);
            const [northBranch] = await connection.query('SELECT id FROM branches WHERE name = ?', ['North Branch']);
            
            if (mainBranch.length > 0 && northBranch.length > 0) {
                await connection.query(`
                    INSERT INTO sub_branches (branch_id, name) VALUES
                    (?, 'IT Support'),
                    (?, 'HR Operations'),
                    (?, 'Finance Team')
                    ON DUPLICATE KEY UPDATE name = VALUES(name)
                `, [mainBranch[0].id, mainBranch[0].id, northBranch[0].id]);
                console.log('Sample sub-branches inserted/updated');
            }
        } catch (err) {
            console.error('Error inserting sub-branches:', err);
        }
        console.log('Sample sub_branches inserted');

        // 4. Insert employees
        const [departmentIds] = await connection.query('SELECT id FROM departments ORDER BY id');
        await connection.query(`
            INSERT INTO employees (name, role, department_id, branch_id) VALUES
            (?, 'admin', ?, ?),
            (?, 'user', ?, ?),
            (?, 'user', ?, ?),
            (?, 'user', ?, ?)
        `, [
            'John Doe', departmentIds[0].id, mainBranchId,
            'Jane Smith', departmentIds[1].id, mainBranchId,
            'Bob Johnson', departmentIds[2].id, northBranchId,
            'Alice Brown', departmentIds[0].id, mainBranchId
        ]);
        console.log('Sample employees inserted');

        // 5. Insert sample IT assets
        const [employeeIds] = await connection.query('SELECT id FROM employees ORDER BY id');
        await connection.query(`
            INSERT INTO it_orders (
                invoice_number, 
                asset_name, 
                asset_type, 
                status, 
                department_id, 
                branch_id, 
                sub_branch_id, 
                assigned_to, 
                purchase_date, 
                price, 
                stock_type, 
                notes
            ) VALUES
            (?, ?, ?, 'Assigned', ?, ?, ?, ?, ?, ?, ?, ?),
            (?, ?, ?, 'Available', ?, ?, ?, NULL, ?, ?, ?, ?),
            (?, ?, ?, 'Assigned', ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            'INV001', 'Laptop', 'Hardware', departmentIds[0].id, mainBranchId, 1, employeeIds[1].id, '2025-01-15', 1200.00, 'Hardware', 'Dell XPS 15',
            'INV002', 'Monitor', 'Hardware', departmentIds[1].id, mainBranchId, 2, '2025-02-20', 300.00, 'Hardware', '24-inch LED Monitor',
            'INV003', 'Software License', 'Software', departmentIds[2].id, northBranchId, 3, employeeIds[3].id, '2025-03-10', 150.00, 'Software', 'Office 365 Pro'
        ]);
        console.log('Sample IT assets inserted');

        // Create suppliers table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS suppliers (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100),
                phone VARCHAR(20),
                location VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('Suppliers table created or already exists');

        // Commented out to preserve existing data
        // console.log('Dropping existing it_orders table...');
        // await connection.query('DROP TABLE IF EXISTS it_orders');
        console.log('Checking if it_orders table exists...');
        
        // Create IT orders table with snake_case column names only if it doesn't exist
        const [tables] = await connection.query('SHOW TABLES LIKE "it_orders"');
        if (tables.length === 0) {
            console.log('Creating new it_orders table...');
        } else {
            console.log('it_orders table already exists, preserving data');
        }

        await connection.query(`
            CREATE TABLE IF NOT EXISTS it_orders (
                id INT PRIMARY KEY AUTO_INCREMENT,
                invoice_number VARCHAR(100) UNIQUE,
                item_name VARCHAR(100) NOT NULL,
                model VARCHAR(100),
                type VARCHAR(50),
                quantity INT DEFAULT 1,
                supplier VARCHAR(100),
                price DECIMAL(10,2),
                assigned_by VARCHAR(100),
                status ENUM('pending', 'approved', 'rejected', 'delivered') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        console.log('Dropping existing it_assets table...');
        try {
            // Drop all foreign key constraints first
            await connection.query('SET FOREIGN_KEY_CHECKS=0');
            await connection.query('DROP TABLE IF EXISTS it_assets');
            await connection.query('SET FOREIGN_KEY_CHECKS=1');
            console.log('Successfully dropped it_assets table');
        } catch (err) {
            console.error('Error dropping it_assets table:', err);
        }
        console.log('Creating new it_assets table...');
        
        // Create IT assets table
        try {
            await connection.query(`
                CREATE TABLE IF NOT EXISTS it_assets (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    invoice_number VARCHAR(100),
                    name VARCHAR(100) NOT NULL,
                    type VARCHAR(50),
                    status VARCHAR(20) DEFAULT 'Available',
                    branch_id INT,
                    sub_branch_id INT,
                    department_id INT,
                    assigned_to INT,
                    price DECIMAL(10,2),
                    stock_type VARCHAR(20),
                    purchase_date DATE,
                    image_url VARCHAR(500),
                    notes TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Created it_assets table successfully');

            // Add foreign key constraints separately
            await connection.query(`
                ALTER TABLE it_assets
                ADD CONSTRAINT fk_it_assets_branch
                FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL
            `);
            console.log('Added branch foreign key');

            await connection.query(`
                ALTER TABLE it_assets
                ADD CONSTRAINT fk_it_assets_department
                FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
            `);
            console.log('Added department foreign key');

            await connection.query(`
                ALTER TABLE it_assets
                ADD CONSTRAINT fk_it_assets_employee
                FOREIGN KEY (assigned_to) REFERENCES employees(id) ON DELETE SET NULL
            `);
            console.log('Added employee foreign key');

            // Add unique constraint for invoice_number
            await connection.query(`
                ALTER TABLE it_assets
                ADD UNIQUE INDEX idx_invoice_number (invoice_number)
            `);
            console.log('Added unique index on invoice_number');
        } catch (err) {
            console.error('Error creating it_assets table:', err);
        }
        console.log('it_assets table created successfully');
        console.log('it_orders table created successfully');
        console.log('IT orders table created or already exists');

        // Create sub_branches table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS sub_branches (
                id INT PRIMARY KEY AUTO_INCREMENT,
                mainBranch VARCHAR(100) NOT NULL,
                subBranchName VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_sub_branch (mainBranch, subBranchName)
            )
        `);
        console.log('Sub_branches table created or already exists');

        // Insert sample sub_branches if table is empty
        const [subBranchCount] = await connection.query('SELECT COUNT(*) as count FROM sub_branches');
        if (subBranchCount[0].count === 0) {
            await connection.query(`
                INSERT INTO sub_branches (mainBranch, subBranchName) VALUES
                ('Main Branch', 'IT Support'),
                ('Main Branch', 'HR Operations'),
                ('North Branch', 'Finance Team')
            `);
            console.log('Sample sub_branches inserted');
        }

        // Create it_orders table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS it_orders (
                id INT PRIMARY KEY AUTO_INCREMENT,
                invoice_number VARCHAR(50) NOT NULL,
                asset_name VARCHAR(100) NOT NULL,
                asset_type VARCHAR(50),
                status ENUM('Available', 'Assigned', 'In Maintenance', 'Disposed') DEFAULT 'Available',
                department_id INT,
                branch_id INT,
                sub_branch_id INT,
                assigned_to INT,
                purchase_date DATE,
                price DECIMAL(10,2),
                stock_type ENUM('Hardware', 'Software', 'Other'),
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (department_id) REFERENCES departments(id),
                FOREIGN KEY (branch_id) REFERENCES branches(id),
                FOREIGN KEY (sub_branch_id) REFERENCES sub_branches(id),
                FOREIGN KEY (assigned_to) REFERENCES employees(id)
            )
        `);
        console.log('IT Orders table created or already exists');

        // Create employees table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS employees (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                role VARCHAR(50) DEFAULT 'user',
                department_id INT,
                branch_id INT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        `);
        console.log('Sample branch data inserted');

        // Insert departments
        await connection.query(`
            INSERT INTO departments (name, branch_id, head_of_department) VALUES
            ('IT Department', 1, 'IT Manager'),
            ('Finance', 1, 'Finance Manager'),
            ('HR', 1, 'HR Manager')
        `);
        console.log('Sample department data inserted');

        // Insert sub_branches
        await connection.query(`
            INSERT INTO sub_branches (mainBranch, subBranchName) VALUES
            ('Main Branch', 'IT Support'),
            ('Main Branch', 'HR Operations'),
            ('North Branch', 'Finance Team')
        `);
        console.log('Sample sub_branches inserted');

        // Insert employees
        await connection.query(`
            INSERT INTO employees (name, role, department_id, branch_id) VALUES
            ('Admin User', 'admin', 1, 1),
            ('IT Manager', 'user', 1, 1),
            ('HR Manager', 'user', 3, 1),
            ('Finance Manager', 'user', 2, 2)
        `);
        console.log('Sample employee data inserted');

        // Insert IT assets
        await connection.query(`
            INSERT INTO it_orders (
                invoice_number, 
                asset_name, 
                asset_type, 
                status, 
                department_id, 
                branch_id, 
                sub_branch_id, 
                assigned_to, 
                purchase_date, 
                price, 
                stock_type, 
                notes
            ) VALUES
            ('INV001', 'Laptop', 'Hardware', 'Assigned', 1, 1, 1, 2, '2025-01-15', 1200.00, 'Hardware', 'Dell XPS 15'),
            ('INV002', 'Monitor', 'Hardware', 'Available', 3, 1, 2, NULL, '2025-02-20', 300.00, 'Hardware', '24-inch LED Monitor'),
            ('INV003', 'Software License', 'Software', 'Assigned', 2, 2, 3, 4, '2025-03-10', 150.00, 'Software', 'Office 365 Pro')
        `);
        console.log('Sample IT assets inserted');

        // Insert sample supplier data if table is empty
        const [supplierRows] = await connection.query('SELECT COUNT(*) as count FROM suppliers');
        if (supplierRows[0].count === 0) {
            await connection.query(`
                INSERT INTO suppliers (name, email, phone, location) VALUES
                ('Tech Supplies Inc.', 'info@techsupplies.com', '+1234567890', '123 Tech Street'),
                ('Office Solutions', 'sales@officesolutions.com', '+0987654321', '456 Office Avenue')
            `);
            console.log('Sample supplier data inserted');
        }

        // Insert sample sub_branches if table is empty
        const [subBranchRows] = await connection.query('SELECT COUNT(*) as count FROM sub_branches');
        if (subBranchRows[0].count === 0) {
            await connection.query(`
                INSERT INTO sub_branches (mainBranch, subBranchName) VALUES
                ('Main Branch', 'IT Support'),
                ('Main Branch', 'HR Operations'),
                ('North Branch', 'Finance Team')
            `);
            console.log('Sample sub_branches inserted');
        }

        // Insert sample employee data if table is empty
        const [empRows] = await connection.query('SELECT COUNT(*) as count FROM employees');
        if (empRows[0].count === 0) {
            await connection.query(`
                INSERT INTO employees (name, role, department_id, branch_id) VALUES
                ('Admin User', 'admin', 1, 1),
                ('IT Manager', 'user', 1, 1),
                ('HR Manager', 'user', 4, 1),
                ('Finance Manager', 'user', 2, 2)
            `);
            console.log('Sample employee data inserted');
        }

        // Insert sample IT assets if table is empty
        const [itAssetRows] = await connection.query('SELECT COUNT(*) as count FROM it_orders');
        if (itAssetRows[0].count === 0) {
            await connection.query(`
                INSERT INTO it_orders (
                    invoice_number, 
                    asset_name, 
                    asset_type, 
                    status, 
                    department_id, 
                    branch_id, 
                    sub_branch_id, 
                    assigned_to, 
                    purchase_date, 
                    price, 
                    stock_type, 
                    notes
                ) VALUES
                ('INV001', 'Laptop', 'Hardware', 'Assigned', 1, 1, 1, 2, '2025-01-15', 1200.00, 'Hardware', 'Dell XPS 15'),
                ('INV002', 'Monitor', 'Hardware', 'Available', 4, 1, 2, NULL, '2025-02-20', 300.00, 'Hardware', '24-inch LED Monitor'),
                ('INV003', 'Software License', 'Software', 'Assigned', 2, 2, 3, 3, '2025-03-10', 150.00, 'Software', 'Office 365 Pro')
            `);
            console.log('Sample IT assets inserted');
        }

        console.log('Database initialization completed successfully');
    } catch (error) {
        console.error('Error initializing database:', error);
        throw error;
    } finally {
        await connection.end();
    }
}

createAndInitializeDatabase().catch(console.error);
