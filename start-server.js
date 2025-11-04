const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();

// Set up middleware
app.use(cors());
app.use(bodyParser.json());

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// MySQL Connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

// Connect to database
db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        process.exit(1);
    }
    console.log('Connected to MySQL database');
});

// Login endpoint
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }
    
    const query = `
        SELECT u.id, u.username, u.role, u.employee_id,
               e.name, e.department_id, e.branch_id,
               d.name as department_name, b.name as branch_name
        FROM users u
        LEFT JOIN employees e ON u.employee_id = e.id
        LEFT JOIN departments d ON e.department_id = d.id
        LEFT JOIN branches b ON e.branch_id = b.id
        WHERE u.username = ? AND u.password = ?
    `;
    
    db.query(query, [username, password], (err, results) => {
        if (err) {
            console.error('Login error:', err);
            return res.status(500).json({ error: 'Internal server error' });
        }
        
        if (results.length === 0) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }
        
        const user = results[0];
        res.json({
            id: user.id,
            username: user.username,
            name: user.name || user.username,
            role: user.role,
            department_name: user.department_name,
            branch_name: user.branch_name
        });
    });
});

// Categories API endpoints
app.get('/api/categories', (req, res) => {
    console.log('Received GET request for categories');
    
    const query = `SELECT id, name, description, created_at FROM categories ORDER BY name`;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching categories:', err);
            res.status(500).json({ error: 'Failed to fetch categories' });
            return;
        }
        console.log('Sending categories:', results);
        res.json(results);
    });
});

app.post('/api/categories', (req, res) => {
    const { name, description } = req.body;
    
    if (!name) {
        return res.status(400).json({ error: 'Category name is required' });
    }
    
    const query = 'INSERT INTO categories (name, description) VALUES (?, ?)';
    
    db.query(query, [name, description], (err, result) => {
        if (err) {
            console.error('Error creating category:', err);
            if (err.code === 'ER_DUP_ENTRY') {
                res.status(400).json({ error: 'Category name already exists' });
            } else {
                res.status(500).json({ error: 'Failed to create category' });
            }
            return;
        }
        res.status(201).json({ id: result.insertId, name, description });
    });
});

// Suppliers API endpoints
app.get('/api/suppliers', (req, res) => {
    console.log('Received GET request for suppliers');
    
    const query = `SELECT id, name, email, phone, location, created_at FROM suppliers ORDER BY name`;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching suppliers:', err);
            res.status(500).json({ error: 'Failed to fetch suppliers' });
            return;
        }
        console.log('Sending suppliers:', results);
        res.json(results);
    });
});

app.post('/api/suppliers', (req, res) => {
    const { name, email, phone, location } = req.body;
    
    if (!name) {
        return res.status(400).json({ error: 'Supplier name is required' });
    }
    
    const query = 'INSERT INTO suppliers (name, email, phone, location) VALUES (?, ?, ?, ?)';
    
    db.query(query, [name, email, phone, location], (err, result) => {
        if (err) {
            console.error('Error creating supplier:', err);
            res.status(500).json({ error: 'Failed to create supplier' });
            return;
        }
        res.status(201).json({ 
            id: result.insertId, 
            name, 
            email, 
            phone, 
            location 
        });
    });
});

// Employees API
app.get('/api/employees', (req, res) => {
    console.log('Received GET request for employees');
    
    const query = `
        SELECT 
            e.id,
            e.name,
            e.position,
            d.name as department,
            b.name as branch
        FROM employees e
        LEFT JOIN departments d ON e.department_id = d.id
        LEFT JOIN branches b ON e.branch_id = b.id
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                error: 'Database error',
                details: err.message
            });
        }
        
        console.log('Sending employees:', results);
        res.json(results || []);
    });
});

// Departments API
app.get('/api/departments', (req, res) => {
    db.query('SELECT * FROM departments ORDER BY name', (err, results) => {
        if (err) {
            console.error('Error fetching departments:', err);
            res.status(500).json({ error: 'Failed to fetch departments' });
            return;
        }
        res.json(results);
    });
});

// Branches API
app.get('/api/branches', (req, res) => {
    db.query('SELECT * FROM branches ORDER BY name', (err, results) => {
        if (err) {
            console.error('Error fetching branches:', err);
            res.status(500).json({ error: 'Failed to fetch branches' });
            return;
        }
        res.json(results);
    });
});

// Test endpoint
app.get('/api/test', (req, res) => {
    console.log('Received test request');
    res.json({ 
        message: 'Server is working!',
        timestamp: new Date().toISOString(),
        server: {
            port: 5051,
            environment: process.env.NODE_ENV || 'development'
        }
    });
});

// Serve HTML files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({
        error: 'Internal Server Error',
        message: err.message
    });
});

// 404 handler
app.use((req, res) => {
    console.error(`404: ${req.method} ${req.url}`);
    res.status(404).json({
        error: 'Not Found',
        message: `The requested resource ${req.url} was not found`
    });
});

const PORT = 5051;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`API endpoints available at: http://localhost:${PORT}/api`);
});
