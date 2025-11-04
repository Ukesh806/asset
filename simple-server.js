const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 5051;

console.log('🚀 Starting Asset Management Server...');

// Middleware
app.use(cors());
app.use(express.static('public'));
app.use(express.json());

// MySQL Connection with better error handling
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management',
    acquireTimeout: 60000,
    timeout: 60000
});

// Connect to database
db.connect((err) => {
    if (err) {
        console.error('❌ MySQL connection failed:', err.message);
        console.log('⚠️ Continuing without database - using fallback mode');
        startServer();
    } else {
        console.log('✅ Connected to MySQL database');
        initializeTables().then(() => {
            startServer();
        }).catch(error => {
            console.error('❌ Database initialization failed:', error);
            startServer();
        });
    }
});

// Initialize database tables
async function initializeTables() {
    try {
        console.log('📋 Initializing database tables...');
        
        // Create categories table
        await db.promise().query(`
            CREATE TABLE IF NOT EXISTS categories (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Insert categories if empty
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

        // Create assets table with all required columns
        await db.promise().query(`
            CREATE TABLE IF NOT EXISTS assets (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                category_id INT,
                subcategory_id INT,
                model_name VARCHAR(100),
                status VARCHAR(50) DEFAULT 'Available',
                quantity INT DEFAULT 1,
                purchase_date DATE,
                purchase_cost DECIMAL(10,2),
                department_id INT,
                branch_id INT,
                image_url VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Add subcategory_id column if it doesn't exist
        try {
            await db.promise().query(`ALTER TABLE assets ADD COLUMN subcategory_id INT`);
        } catch (err) {
            // Column already exists, ignore error
        }

        // Create departments table
        await db.promise().query(`
            CREATE TABLE IF NOT EXISTS departments (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create branches table
        await db.promise().query(`
            CREATE TABLE IF NOT EXISTS branches (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create subcategories table
        await db.promise().query(`
            CREATE TABLE IF NOT EXISTS subcategories (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                category_id INT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Insert sample data
        const [deptCount] = await db.promise().query('SELECT COUNT(*) as count FROM departments');
        if (deptCount[0].count === 0) {
            await db.promise().query(`
                INSERT INTO departments (name) VALUES 
                ('IT Department'), ('Finance Department'), ('Human Resources'), ('Operations')
            `);
            console.log('✅ Sample departments inserted');
        }

        const [branchCount] = await db.promise().query('SELECT COUNT(*) as count FROM branches');
        if (branchCount[0].count === 0) {
            await db.promise().query(`
                INSERT INTO branches (name) VALUES 
                ('Main Branch'), ('CJS Branch'), ('City Tyre Branch'), ('Warehouse')
            `);
            console.log('✅ Sample branches inserted');
        }

        console.log('✅ Database tables initialized successfully');
    } catch (error) {
        console.error('❌ Database initialization failed:', error.message);
        throw error;
    }
}

// API Routes
app.get('/api/categories', async (req, res) => {
    try {
        const [results] = await db.promise().query('SELECT * FROM categories ORDER BY name');
        res.json(results);
    } catch (err) {
        console.error('Error fetching categories:', err);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

app.get('/api/departments', async (req, res) => {
    try {
        const [results] = await db.promise().query('SELECT * FROM departments ORDER BY name');
        res.json(results);
    } catch (err) {
        console.error('Error fetching departments:', err);
        res.status(500).json({ error: 'Failed to fetch departments' });
    }
});

app.get('/api/branches', async (req, res) => {
    try {
        const [results] = await db.promise().query('SELECT * FROM branches ORDER BY name');
        res.json(results);
    } catch (err) {
        console.error('Error fetching branches:', err);
        res.status(500).json({ error: 'Failed to fetch branches' });
    }
});

app.get('/api/assets', async (req, res) => {
    try {
        const query = `
            SELECT a.*, 
                   COALESCE(c.name, '') as category_name,
                   COALESCE(d.name, '') as department_name,
                   COALESCE(b.name, '') as branch_name,
                   COALESCE(s.name, '') as subcategory_name
            FROM assets a
            LEFT JOIN categories c ON a.category_id = c.id
            LEFT JOIN departments d ON a.department_id = d.id
            LEFT JOIN branches b ON a.branch_id = b.id
            LEFT JOIN subcategories s ON a.subcategory_id = s.id
            ORDER BY a.created_at DESC
        `;
        
        const [results] = await db.promise().query(query);
        res.json(results || []);
    } catch (err) {
        console.error('Error fetching assets:', err);
        res.status(500).json({ error: 'Failed to fetch assets', details: err.message });
    }
});

app.post('/api/assets', async (req, res) => {
    try {
        console.log('=== POST /api/assets called ===');
        console.log('Request body:', req.body);
        
        const { 
            name, 
            category_id,
            quantity,
            model_name, 
            status, 
            purchase_date, 
            purchase_cost, 
            department_id, 
            branch_id 
        } = req.body;

        // Validate required fields
        if (!name || name.trim() === '') {
            console.log('❌ Asset name is required');
            return res.status(400).json({ error: 'Asset name is required' });
        }

        const query = `
            INSERT INTO assets (name, category_id, quantity, model_name, status, purchase_date, purchase_cost, department_id, branch_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            name.trim(),
            category_id || null,
            parseInt(quantity) || 1,
            model_name || null,
            status || 'Available',
            purchase_date || null,
            parseFloat(purchase_cost) || null,
            department_id || null,
            branch_id || null
        ];

        console.log('Executing query with values:', values);

        const [result] = await db.promise().query(query, values);
        
        console.log('✅ Asset saved successfully with ID:', result.insertId);
        
        res.status(201).json({ 
            id: result.insertId, 
            name: name.trim(),
            category_id,
            quantity: parseInt(quantity) || 1,
            model_name,
            status: status || 'Available',
            purchase_date,
            purchase_cost,
            department_id,
            branch_id,
            message: 'Asset created successfully'
        });
    } catch (err) {
        console.error('=== ERROR in POST /api/assets ===');
        console.error('Error details:', err);
        console.error('Error message:', err.message);
        console.error('Error code:', err.code);
        res.status(500).json({ 
            error: 'Failed to create asset', 
            details: err.message,
            code: err.code 
        });
    }
});

app.get('/api/assets/:id', async (req, res) => {
    try {
        const query = `
            SELECT a.*, 
                   c.name as category_name,
                   d.name as department_name,
                   b.name as branch_name
            FROM assets a
            LEFT JOIN categories c ON a.category_id = c.id
            LEFT JOIN departments d ON a.department_id = d.id
            LEFT JOIN branches b ON a.branch_id = b.id
            WHERE a.id = ?
        `;
        
        const [results] = await db.promise().query(query, [req.params.id]);
        
        if (results.length === 0) {
            return res.status(404).json({ error: 'Asset not found' });
        }
        
        res.json(results[0]);
    } catch (err) {
        console.error('Error fetching asset:', err);
        res.status(500).json({ error: 'Failed to fetch asset' });
    }
});

app.delete('/api/assets/:id', async (req, res) => {
    try {
        const [result] = await db.promise().query('DELETE FROM assets WHERE id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Asset not found' });
        }
        
        console.log('✅ Asset deleted, ID:', req.params.id);
        res.status(204).send();
    } catch (err) {
        console.error('Error deleting asset:', err);
        res.status(500).json({ error: 'Failed to delete asset' });
    }
});

// Server startup function
function startServer() {
    app.listen(PORT, () => {
        console.log(`✅ Asset Management Server running on http://localhost:${PORT}`);
        console.log('🌐 Ready to handle asset requests');
    }).on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`❌ Port ${PORT} is already in use`);
            process.exit(1);
        } else {
            console.error('❌ Server error:', err);
            process.exit(1);
        }
    });
}

module.exports = app;
