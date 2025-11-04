const mysql = require('mysql2');

// Database connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function initializeDatabase() {
    try {
        console.log('🔄 Initializing database...');
        
        // Connect to MySQL
        await new Promise((resolve, reject) => {
            db.connect((err) => {
                if (err) reject(err);
                else resolve();
            });
        });
        console.log('✅ Connected to MySQL');

        // Create database
        await db.promise().query('CREATE DATABASE IF NOT EXISTS asset_management');
        await db.promise().query('USE asset_management');
        console.log('✅ Database asset_management ready');

        // Create all tables
        const tables = [
            {
                name: 'categories',
                sql: `CREATE TABLE IF NOT EXISTS categories (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    description TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'departments',
                sql: `CREATE TABLE IF NOT EXISTS departments (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(100) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'branches',
                sql: `CREATE TABLE IF NOT EXISTS branches (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(100) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'employees',
                sql: `CREATE TABLE IF NOT EXISTS employees (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(100) NOT NULL,
                    email VARCHAR(100),
                    department_id INT,
                    branch_id INT,
                    position VARCHAR(100),
                    phone VARCHAR(20),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'users',
                sql: `CREATE TABLE IF NOT EXISTS users (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    username VARCHAR(50) NOT NULL UNIQUE,
                    password VARCHAR(100) NOT NULL,
                    role VARCHAR(20) DEFAULT 'user',
                    employee_id INT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'assets',
                sql: `CREATE TABLE IF NOT EXISTS assets (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(100) NOT NULL,
                    type VARCHAR(50),
                    status VARCHAR(50) DEFAULT 'Available',
                    quantity INT DEFAULT 1,
                    purchase_date DATE,
                    purchase_cost DECIMAL(10,2),
                    assigned_to INT,
                    department_id INT,
                    branch_id INT,
                    category_id INT,
                    subcategory_id INT,
                    image_url VARCHAR(255),
                    model_name VARCHAR(100),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'it_assets',
                sql: `CREATE TABLE IF NOT EXISTS it_assets (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(100) NOT NULL,
                    category_id INT,
                    model_name VARCHAR(100),
                    status VARCHAR(50) DEFAULT 'Available',
                    quantity INT DEFAULT 1,
                    purchase_date DATE,
                    purchase_cost DECIMAL(10,2),
                    department_id INT,
                    branch_id INT,
                    image_url VARCHAR(255),
                    serial_number VARCHAR(100),
                    warranty_expiry DATE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'it_orders',
                sql: `CREATE TABLE IF NOT EXISTS it_orders (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    asset_name VARCHAR(100) NOT NULL,
                    category_id INT,
                    model_name VARCHAR(100),
                    quantity INT DEFAULT 1,
                    estimated_cost DECIMAL(10,2),
                    department_id INT,
                    branch_id INT,
                    priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
                    status ENUM('pending', 'approved', 'ordered', 'delivered') DEFAULT 'pending',
                    requested_by VARCHAR(100),
                    justification TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'suppliers',
                sql: `CREATE TABLE IF NOT EXISTS suppliers (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(100) NOT NULL,
                    contact_person VARCHAR(100),
                    email VARCHAR(100),
                    phone VARCHAR(20),
                    address TEXT,
                    status VARCHAR(20) DEFAULT 'active',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'supplies',
                sql: `CREATE TABLE IF NOT EXISTS supplies (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(100) NOT NULL,
                    category_id INT,
                    quantity INT DEFAULT 0,
                    unit_price DECIMAL(10,2),
                    supplier_id INT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'warehouse_items',
                sql: `CREATE TABLE IF NOT EXISTS warehouse_items (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(100) NOT NULL,
                    category_id INT,
                    quantity INT DEFAULT 0,
                    price DECIMAL(10,2),
                    supplier_id INT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            },
            {
                name: 'warehouse_claims',
                sql: `CREATE TABLE IF NOT EXISTS warehouse_claims (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    item_id INT,
                    claim_type ENUM('damage', 'replacement', 'received') NOT NULL,
                    quantity INT NOT NULL,
                    reason TEXT,
                    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
                    created_by VARCHAR(100),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`
            }
        ];

        // Create each table
        for (const table of tables) {
            await db.promise().query(table.sql);
            console.log(`✅ Table ${table.name} created/verified`);
        }

        // Insert sample data
        await insertSampleData();
        
        console.log('🎉 Database initialization complete!');
        
    } catch (error) {
        console.error('❌ Database initialization failed:', error.message);
        throw error;
    } finally {
        db.end();
    }
}

async function insertSampleData() {
    // Categories
    const [categoryCount] = await db.promise().query('SELECT COUNT(*) as count FROM categories');
    if (categoryCount[0].count === 0) {
        await db.promise().query(`
            INSERT INTO categories (name, description) VALUES 
            ('Electronics', 'Electronic devices and equipment'),
            ('Furniture', 'Office and workplace furniture'),
            ('Vehicles', 'Company vehicles and transportation'),
            ('IT Equipment', 'Computers, servers, and IT hardware'),
            ('Office Supplies', 'General office supplies and materials'),
            ('Hardware', 'Hardware equipment and tools')
        `);
        console.log('✅ Sample categories inserted');
    }

    // Departments
    const [deptCount] = await db.promise().query('SELECT COUNT(*) as count FROM departments');
    if (deptCount[0].count === 0) {
        await db.promise().query(`
            INSERT INTO departments (name) VALUES 
            ('IT Department'),
            ('Finance Department'),
            ('Human Resources'),
            ('Operations'),
            ('Sales'),
            ('Administration')
        `);
        console.log('✅ Sample departments inserted');
    }

    // Branches
    const [branchCount] = await db.promise().query('SELECT COUNT(*) as count FROM branches');
    if (branchCount[0].count === 0) {
        await db.promise().query(`
            INSERT INTO branches (name) VALUES 
            ('Main Branch'),
            ('CJS Branch'),
            ('City Tyre Branch'),
            ('Warehouse')
        `);
        console.log('✅ Sample branches inserted');
    }

    // Admin user
    const [userCount] = await db.promise().query('SELECT COUNT(*) as count FROM users WHERE username = "admin"');
    if (userCount[0].count === 0) {
        await db.promise().query(`
            INSERT INTO users (username, password, role) VALUES 
            ('admin', 'admin123', 'admin')
        `);
        console.log('✅ Admin user created');
    }

    // Sample suppliers
    const [supplierCount] = await db.promise().query('SELECT COUNT(*) as count FROM suppliers');
    if (supplierCount[0].count === 0) {
        await db.promise().query(`
            INSERT INTO suppliers (name, contact_person, email, phone, address) VALUES 
            ('Tech Solutions Ltd', 'John Doe', 'john@techsolutions.com', '+256700123456', 'Kampala, Uganda'),
            ('Office Furniture Co', 'Jane Smith', 'jane@furniture.com', '+256700654321', 'Entebbe, Uganda'),
            ('Vehicle Dealers', 'Mike Johnson', 'mike@vehicles.com', '+256700987654', 'Jinja, Uganda')
        `);
        console.log('✅ Sample suppliers inserted');
    }
}

// Run initialization
initializeDatabase().catch(console.error);
