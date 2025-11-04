import express from 'express';
import mysql from 'mysql2';
import cors from 'cors';
import bodyParser from 'body-parser';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

// Reset supplier IDs to start from 1
async function resetSupplierIds() {
    try {
        // Get all suppliers ordered by ID
        const [suppliers] = await db.promise().query('SELECT * FROM suppliers ORDER BY id');
        
        // Create temporary table
        await db.promise().query('CREATE TEMPORARY TABLE temp_suppliers LIKE suppliers');
        
        // Insert all suppliers into temp table with new IDs
        for (let i = 0; i < suppliers.length; i++) {
            const supplier = suppliers[i];
            await db.promise().query(
                'INSERT INTO temp_suppliers (id, name, contact_person, email, phone, address, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [i + 1, supplier.name, supplier.contact_person, supplier.email, supplier.phone, supplier.address, supplier.status, supplier.created_at]
            );
        }
        
        // Drop original table and rename temp table
        await db.promise().query('DROP TABLE suppliers');
        await db.promise().query('CREATE TABLE suppliers LIKE temp_suppliers');
        await db.promise().query('INSERT INTO suppliers SELECT * FROM temp_suppliers');
        await db.promise().query('DROP TABLE temp_suppliers');
        
        // Reset auto-increment
        await db.promise().query('ALTER TABLE suppliers AUTO_INCREMENT = ?', [suppliers.length + 1]);
        
        console.log('Supplier IDs reset successfully');
    } catch (err) {
        console.error('Error resetting supplier IDs:', err);
        throw err;
    }
}

// Reset auto-increment for suppliers table
async function resetSupplierAutoIncrement() {
    try {
        // Get max ID
        const [rows] = await db.promise().query('SELECT MAX(id) as maxId FROM suppliers');
        const maxId = rows[0].maxId || 0;
        
        // Reset auto-increment to max ID + 1
        await db.promise().query('ALTER TABLE suppliers AUTO_INCREMENT = ?', [maxId + 1]);
        console.log('Suppliers auto-increment reset to:', maxId + 1);
    } catch (err) {
        console.error('Error resetting suppliers auto-increment:', err);
    }
}

app.use(cors());
app.use(express.static('public'));
app.use(express.json());

// Reset supplier IDs endpoint
app.post('/api/suppliers/reset-ids', async (req, res) => {
    try {
        await resetSupplierIds();
        res.json({ message: 'Supplier IDs reset successfully' });
    } catch (err) {
        console.error('Error resetting supplier IDs:', err);
        res.status(500).json({ error: 'Failed to reset supplier IDs' });
    }
});

// MySQL Connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

db.connect(async (err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('Connected to MySQL server');

    try {
        // Create database if not exists
        await db.promise().query('CREATE DATABASE IF NOT EXISTS asset_management');
        await db.promise().query('USE asset_management');
        console.log('Using asset_management database');

        // Create departments table
        await db.promise().query(
            'CREATE TABLE IF NOT EXISTS departments (' +
            'id INT PRIMARY KEY AUTO_INCREMENT,' +
            'name VARCHAR(100) NOT NULL,' +
            'created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP' +
            ')');

        // Create branches table
        await db.promise().query(
            'CREATE TABLE IF NOT EXISTS branches (' +
            'id INT PRIMARY KEY AUTO_INCREMENT,' +
            'name VARCHAR(100) NOT NULL,' +
            'created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP' +
            ')');

        // Create employees table
        await db.promise().query(
            'CREATE TABLE IF NOT EXISTS employees (' +
            'id INT PRIMARY KEY AUTO_INCREMENT,' +
            'name VARCHAR(100) NOT NULL,' +
            'email VARCHAR(100),' +
            'department_id INT,' +
            'branch_id INT,' +
            'created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,' +
            'FOREIGN KEY (department_id) REFERENCES departments(id),' +
            'FOREIGN KEY (branch_id) REFERENCES branches(id)' +
            ')');

        // Create users table
        await db.promise().query(
            'CREATE TABLE IF NOT EXISTS users (' +
            'id INT PRIMARY KEY AUTO_INCREMENT,' +
            'username VARCHAR(50) NOT NULL UNIQUE,' +
            'password VARCHAR(100) NOT NULL,' +
            'role VARCHAR(20) NOT NULL,' +
            'employee_id INT,' +
            'created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,' +
            'FOREIGN KEY (employee_id) REFERENCES employees(id)' +
            ')');

        // Create users table with updated schema
        await db.promise().query('DROP TABLE IF EXISTS users');
        console.log('Dropped users table');

        await db.promise().query(
            'CREATE TABLE users (' +
            'id INT PRIMARY KEY AUTO_INCREMENT,' +
            'username VARCHAR(50) NOT NULL UNIQUE,' +
            'password VARCHAR(100) NOT NULL,' +
            'role VARCHAR(20) DEFAULT \'user\',' +
            'employee_id INT,' +
            'FOREIGN KEY (employee_id) REFERENCES employees(id)' +
            ')');
        console.log('Created users table');

        // Create admin user if not exists
        const [existingAdmin] = await db.promise().query(
            'SELECT * FROM users WHERE username = ?',
            ['admin']
        );

        if (!existingAdmin.length) {
            await db.promise().query(
                'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
                ['admin', 'admin123', 'admin']
            );
            console.log('Created admin user');
        }

        // Verify database setup
        const [users] = await db.promise().query('SELECT * FROM users');
        console.log('Users in database:', users);
        console.log('Database initialization complete');
    } catch (error) {
        console.error('Error during database initialization:', error);
        process.exit(1);
    }
});

// Start server

// API Routes

// Login endpoint
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    try {
        const [users] = await db.promise().query(
            `SELECT u.*, e.name, e.department_id, e.branch_id, d.name as department_name, b.name as branch_name 
             FROM users u 
             LEFT JOIN employees e ON u.employee_id = e.id 
             LEFT JOIN departments d ON e.department_id = d.id 
             LEFT JOIN branches b ON e.branch_id = b.id 
             WHERE u.username = ? AND u.password = ?`,
            [username, password]
        );

        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        const user = users[0];
        const token = 'dummy-token-' + Math.random();

        // Log successful login
        try {
            await db.promise().query(
                'INSERT INTO login_history (employee_id, username, login_time) VALUES (?, ?, NOW())',
                [user.employee_id || user.id, username]
            );
        } catch (loginErr) {
            console.error('Error logging login history:', loginErr);
            // Continue with login even if history logging fails
        }

        res.json({
            token,
            id: user.id,
            name: user.name,
            role: user.role,
            department_name: user.department_name,
            branch_name: user.branch_name
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get supply movement history
app.get('/api/supplies/movement-history', (req, res) => {
    const days = req.query.days || 7;
    const query = `
        SELECT s.*, u1.name as from_user, u2.name as to_user, b1.name as from_branch, b2.name as to_branch
        FROM supply_movements s
        LEFT JOIN users u1 ON s.from_user_id = u1.id
        LEFT JOIN users u2 ON s.to_user_id = u2.id
        LEFT JOIN branches b1 ON s.from_branch_id = b1.id
        LEFT JOIN branches b2 ON s.to_branch_id = b2.id
        WHERE s.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        ORDER BY s.created_at DESC
    `;
    
    db.query(query, [days], (err, results) => {
        if (err) {
            console.error('Error fetching supply movement history:', err);
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Get all suppliers
app.get('/api/suppliers', (req, res) => {
    const query = 'SELECT * FROM suppliers ORDER BY id ASC';
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching suppliers:', err);
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Get all supplies
app.get('/api/supplies', (req, res) => {
    const query = `
        SELECT s.*, c.name as category_name
        FROM supplies s
        LEFT JOIN categories c ON s.category_id = c.id
        ORDER BY s.name
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching supplies:', err);
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Get single supply
app.get('/api/supplies/:id', (req, res) => {
    const query = `
        SELECT s.*, c.name as category_name
        FROM supplies s
        LEFT JOIN categories c ON s.category_id = c.id
        WHERE s.id = ?
    `;
    
    db.query(query, [req.params.id], (err, results) => {
        if (err) {
            console.error('Error fetching supply:', err);
            res.status(500).json({ error: err.message });
            return;
        }
        if (results.length === 0) {
            res.status(404).json({ error: 'Supply not found' });
            return;
        }
        res.json(results[0]);
    });
});

// Reorder employee IDs
app.post('/api/reorder-employees', (req, res) => {
    const queries = [
        'SET FOREIGN_KEY_CHECKS=0;',
        'CREATE TABLE temp_employees LIKE employees;',
        'INSERT INTO temp_employees SELECT * FROM employees ORDER BY id;',
        'TRUNCATE TABLE employees;',
        'ALTER TABLE employees AUTO_INCREMENT = 1;',
        'INSERT INTO employees SELECT * FROM temp_employees ORDER BY id;',
        'DROP TABLE temp_employees;',
        'SET FOREIGN_KEY_CHECKS=1;'
    ];

    connection.beginTransaction(err => {
        if (err) {
            return res.status(500).json({ error: 'Transaction start failed' });
        }

        const executeQueries = (index) => {
            if (index >= queries.length) {
                connection.commit(err => {
                    if (err) {
                        connection.rollback();
                        return res.status(500).json({ error: 'Commit failed' });
                    }
                    res.json({ message: 'Employee IDs reordered successfully' });
                });
                return;
            }

            connection.query(queries[index], (err) => {
                if (err) {
                    connection.rollback();
                    return res.status(500).json({ error: 'Query failed: ' + queries[index] });
                }
                executeQueries(index + 1);
            });
        };

        executeQueries(0);
    });
});

// Get all employees
app.get('/api/employees', (req, res) => {
    const query = `
        SELECT e.*, d.name as department_name, b.name as branch_name,
        ROW_NUMBER() OVER (ORDER BY e.id) as display_id
        FROM employees e
        LEFT JOIN departments d ON e.department_id = d.id
        LEFT JOIN branches b ON e.branch_id = b.id
        ORDER BY e.id
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching employees:', err);
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Create new employee
app.post('/api/employees', (req, res) => {
    const { name, department_id, branch_id, password, role } = req.body;
    
    if (!name || !department_id || !branch_id || !password || !role) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const query = 'INSERT INTO employees (name, department_id, branch_id) VALUES (?, ?, ?)';
    db.query(query, [name, department_id, branch_id], (error, results) => {
        if (error) {
            console.error('Error creating employee:', error);
            return res.status(500).json({ error: 'Failed to create employee' });
        }

        const employeeId = results.insertId;
        const userQuery = 'INSERT INTO users (username, password, employee_id, role) VALUES (?, ?, ?, ?)';
        db.query(userQuery, [name, password, employeeId, role], (userError) => {
            if (userError) {
                console.error('Error creating user account:', userError);
                // Delete the employee if user creation fails
                db.query('DELETE FROM employees WHERE id = ?', [employeeId]);
                return res.status(500).json({ error: 'Failed to create user account' });
            }
            res.json({ id: employeeId, message: 'Employee and user account created successfully' });
        });
    });
});

// Update employee
app.put('/api/employees/:id', (req, res) => {
    const { name, department_id, branch_id, position, email, phone } = req.body;
    
    if (!name) {
        res.status(400).json({ error: 'Employee name is required' });
        return;
    }

    const query = `
        UPDATE employees 
        SET name = ?, department_id = ?, branch_id = ?, position = ?, email = ?, phone = ?
        WHERE id = ?
    `;
    
    db.query(query, 
        [name, department_id || null, branch_id || null, position || null, email || null, phone || null, req.params.id],
        (err) => {
            if (err) {
                console.error('Error updating employee:', err);
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({
                id: parseInt(req.params.id),
                name,
                department_id,
                branch_id,
                position,
                email,
                phone
            });
        });
});

// Delete employee
app.delete('/api/employees/:id', (req, res) => {
    const employeeId = req.params.id;
    
    // Check if employee is being referenced by other tables
    const checkReferencesQuery = `
        SELECT 
            (SELECT COUNT(*) FROM assets WHERE assigned_to = ?) as asset_count,
            (SELECT COUNT(*) FROM transfers WHERE assigned_to = ?) as transfer_count
    `;
    
    db.query(checkReferencesQuery, [employeeId, employeeId], (err, results) => {
        if (err) {
            console.error('Error checking employee references:', err);
            res.status(500).json({ error: 'Failed to check employee references' });
            return;
        }
        
        const assetCount = results[0].asset_count;
        const transferCount = results[0].transfer_count;
        const totalReferences = assetCount + transferCount;
        
        if (totalReferences > 0) {
            let errorMsg = `Cannot delete employee. It is referenced by `;
            let details = [];
            if (assetCount > 0) details.push(`${assetCount} asset(s)`);
            if (transferCount > 0) details.push(`${transferCount} transfer(s)`);
            errorMsg += details.join(' and ') + '. Please remove these references first.';
            
            res.status(400).json({ 
                error: errorMsg,
                referenceCount: totalReferences,
                assetCount: assetCount,
                transferCount: transferCount
            });
            return;
        }
        
        // If no references, proceed with deletion
        const deleteQuery = 'DELETE FROM employees WHERE id = ?';
        db.query(deleteQuery, [employeeId], (err, result) => {
            if (err) {
                console.error('Error deleting employee:', err);
                res.status(500).json({ error: 'Failed to delete employee: ' + err.message });
                return;
            }
            
            if (result.affectedRows === 0) {
                res.status(404).json({ error: 'Employee not found' });
                return;
            }
            
            console.log('Employee deleted successfully, ID:', employeeId);
            res.json({ message: 'Employee deleted successfully' });
        });
    });
});

// Get all branches
app.get('/api/branches', (req, res) => {
    const query = `
        SELECT id, name 
        FROM branches 
        ORDER BY name
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching branches:', err);
            res.status(500).json({ error: 'Failed to fetch branches' });
            return;
        }
        res.json(results);
    });
});

// Get single branch
app.get('/api/branches/:id', (req, res) => {
    const query = `
        SELECT id, name 
        FROM branches 
        WHERE id = ?
    `;
    
    db.query(query, [req.params.id], (err, results) => {
        if (err) {
            console.error('Error fetching branch:', err);
            res.status(500).json({ error: 'Failed to fetch branch' });
            return;
        }
        if (results.length === 0) {
            res.status(404).json({ error: 'Branch not found' });
            return;
        }
        res.json(results[0]);
    });
});

// Create new branch
app.post('/api/branches', (req, res) => {
    const { name } = req.body;
    const query = 'INSERT INTO branches (name) VALUES (?)';
    
    db.query(query, [name], (err, result) => {
        if (err) {
            console.error('Error creating branch:', err);
            res.status(500).json({ error: 'Failed to create branch' });
            return;
        }
        res.status(201).json({ id: result.insertId, name });
    });
});

// Update branch
app.put('/api/branches/:id', (req, res) => {
    const { name } = req.body;
    const query = 'UPDATE branches SET name = ? WHERE id = ?';
    
    db.query(query, [name, req.params.id], (err) => {
        if (err) {
            console.error('Error updating branch:', err);
            res.status(500).json({ error: 'Failed to update branch' });
            return;
        }
        res.json({ id: req.params.id, name });
    });
});

// Delete branch
app.delete('/api/branches/:id', (req, res) => {
    const branchId = req.params.id;
    
    // Check if branch is being referenced by other tables
    const checkReferencesQuery = `
        SELECT 
            (SELECT COUNT(*) FROM employees WHERE branch_id = ?) as employee_count,
            (SELECT COUNT(*) FROM assets WHERE branch_id = ?) as asset_count
    `;
    
    db.query(checkReferencesQuery, [branchId, branchId], (err, results) => {
        if (err) {
            console.error('Error checking branch references:', err);
            res.status(500).json({ error: 'Failed to check branch references' });
            return;
        }
        
        const employeeCount = results[0].employee_count;
        const assetCount = results[0].asset_count;
        const totalReferences = employeeCount + assetCount;
        
        if (totalReferences > 0) {
            let errorMsg = `Cannot delete branch. It is referenced by `;
            let details = [];
            if (employeeCount > 0) details.push(`${employeeCount} employee(s)`);
            if (assetCount > 0) details.push(`${assetCount} asset(s)`);
            errorMsg += details.join(' and ') + '. Please remove these references first.';
            
            res.status(400).json({ 
                error: errorMsg,
                referenceCount: totalReferences,
                employeeCount: employeeCount,
                assetCount: assetCount
            });
            return;
        }
        
        // If no references, proceed with deletion
        const deleteQuery = 'DELETE FROM branches WHERE id = ?';
        db.query(deleteQuery, [branchId], (err, result) => {
            if (err) {
                console.error('Error deleting branch:', err);
                res.status(500).json({ error: 'Failed to delete branch: ' + err.message });
                return;
            }
            
            if (result.affectedRows === 0) {
                res.status(404).json({ error: 'Branch not found' });
                return;
            }
            
            console.log('Branch deleted successfully, ID:', branchId);
            res.json({ message: 'Branch deleted successfully' });
        });
    });
});

// Get all departments
app.get('/api/departments', (req, res) => {
    const query = `
        SELECT id, name 
        FROM departments 
        ORDER BY name
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching departments:', err);
            res.status(500).json({ error: 'Failed to fetch departments' });
            return;
        }
        res.json(results);
    });
});

// Get single department
app.get('/api/departments/:id', (req, res) => {
    const query = `
        SELECT id, name 
        FROM departments 
        WHERE id = ?
    `;
    
    db.query(query, [req.params.id], (err, results) => {
        if (err) {
            console.error('Error fetching department:', err);
            res.status(500).json({ error: 'Failed to fetch department' });
            return;
        }
        if (results.length === 0) {
            res.status(404).json({ error: 'Department not found' });
            return;
        }
        res.json(results[0]);
    });
});

// Create new department
app.post('/api/departments', (req, res) => {
    const { name } = req.body;
    const query = 'INSERT INTO departments (name) VALUES (?)';
    
    db.query(query, [name], (err, result) => {
        if (err) {
            console.error('Error creating department:', err);
            res.status(500).json({ error: 'Failed to create department' });
            return;
        }
        res.status(201).json({ id: result.insertId, name });
    });
});

// Update department
app.put('/api/departments/:id', (req, res) => {
    const { name } = req.body;
    const query = 'UPDATE departments SET name = ? WHERE id = ?';
    
    db.query(query, [name, req.params.id], (err) => {
        if (err) {
            console.error('Error updating department:', err);
            res.status(500).json({ error: 'Failed to update department' });
            return;
        }
        res.json({ id: req.params.id, name });
    });
});

// Delete department
app.delete('/api/departments/:id', (req, res) => {
    const departmentId = req.params.id;
    
    // Check if department is being referenced by other tables
    const checkReferencesQuery = `
        SELECT 
            (SELECT COUNT(*) FROM employees WHERE department_id = ?) as employee_count,
            (SELECT COUNT(*) FROM assets WHERE department_id = ?) as asset_count
    `;
    
    db.query(checkReferencesQuery, [departmentId, departmentId], (err, results) => {
        if (err) {
            console.error('Error checking department references:', err);
            res.status(500).json({ error: 'Failed to check department references' });
            return;
        }
        
        const employeeCount = results[0].employee_count;
        const assetCount = results[0].asset_count;
        const totalReferences = employeeCount + assetCount;
        
        if (totalReferences > 0) {
            let errorMsg = `Cannot delete department. It is referenced by `;
            let details = [];
            if (employeeCount > 0) details.push(`${employeeCount} employee(s)`);
            if (assetCount > 0) details.push(`${assetCount} asset(s)`);
            errorMsg += details.join(' and ') + '. Please remove these references first.';
            
            res.status(400).json({ 
                error: errorMsg,
                referenceCount: totalReferences,
                employeeCount: employeeCount,
                assetCount: assetCount
            });
            return;
        }
        
        // If no references, proceed with deletion
        const deleteQuery = 'DELETE FROM departments WHERE id = ?';
        db.query(deleteQuery, [departmentId], (err, result) => {
            if (err) {
                console.error('Error deleting department:', err);
                res.status(500).json({ error: 'Failed to delete department: ' + err.message });
                return;
            }
            
            if (result.affectedRows === 0) {
                res.status(404).json({ error: 'Department not found' });
                return;
            }
            
            console.log('Department deleted successfully, ID:', departmentId);
            res.json({ message: 'Department deleted successfully' });
        });
    });
});

// Get all assets
app.get('/api/assets', (req, res) => {
    const query = `
        SELECT a.*, 
               d.name as department_name, 
               b.name as branch_name,
               c.name as category_name
        FROM assets a
        LEFT JOIN departments d ON a.department_id = d.id
        LEFT JOIN branches b ON a.branch_id = b.id
        LEFT JOIN categories c ON a.category_id = c.id
        ORDER BY a.name
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching assets:', err);
            res.status(500).json({ error: 'Failed to fetch assets' });
            return;
        }
        
        // Debug logging
        console.log('Assets API - Total results:', results.length);
        if (results.length > 0) {
            console.log('Sample asset data:', {
                id: results[0].id,
                name: results[0].name,
                category_id: results[0].category_id,
                category_name: results[0].category_name,
                image_url: results[0].image_url
            });
        }
        
        res.json(results);
    });
});

// Configure multer for file upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/uploads/assets/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Not an image! Please upload an image.'), false);
        }
    }
});

// Update assets table to include image_url
app.post('/api/assets', upload.single('image'), (req, res) => {
    const { 
        name, 
        category_id,
        subcategory_id,
        model_name, 
        status, 
        purchase_date, 
        purchase_cost, 
        department_id, 
        branch_id,
        quantity
    } = req.body;

    let image_url = null;
    if (req.file) {
        image_url = `/uploads/${req.file.filename}`;
    }

    const query = `
        INSERT INTO assets (
            name, 
            category_id,
            subcategory_id,
            model_name, 
            status, 
            purchase_date, 
            purchase_cost, 
            department_id, 
            branch_id,
            image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        name,
        category_id,
        subcategory_id,
        model_name,
        status,
        purchase_date || null,
        purchase_cost || null,
        department_id || null,
        branch_id || null,
        image_url
    ];

    db.query(query, values, (err, result) => {
        if (err) {
            console.error('Error creating asset:', err);
            console.error('Full error details:', err);
            console.error('Query values:', values);
            res.status(500).json({ error: 'Failed to create asset: ' + err.message });
            return;
        }
        console.log('Asset created successfully, ID:', result.insertId);
        res.status(201).json({ 
            id: result.insertId,
            message: 'Asset created successfully'
        });
    });
});

// Upload image for existing asset
app.post('/api/assets/:id/image', upload.single('image'), (req, res) => {
    const assetId = req.params.id;
    
    if (!req.file) {
        return res.status(400).json({ error: 'No image file provided' });
    }
    
    const image_url = `/uploads/assets/${req.file.filename}`;
    
    const query = 'UPDATE assets SET image_url = ? WHERE id = ?';
    
    db.query(query, [image_url, assetId], (err, result) => {
        if (err) {
            console.error('Error updating asset image:', err);
            res.status(500).json({ error: 'Failed to update asset image' });
            return;
        }
        
        if (result.affectedRows === 0) {
            res.status(404).json({ error: 'Asset not found' });
            return;
        }
        
        res.json({ 
            message: 'Image uploaded successfully',
            image_url: image_url
        });
    });
});

app.get('/api/assets/:id', (req, res) => {
    const query = `
        SELECT a.*, 
               d.name as department_name, 
               b.name as branch_name,
               c.name as category_name
        FROM assets a
        LEFT JOIN departments d ON a.department_id = d.id
        LEFT JOIN branches b ON a.branch_id = b.id
        LEFT JOIN categories c ON a.category_id = c.id
        WHERE a.id = ?
    `;
    
    db.query(query, [req.params.id], (err, results) => {
        if (err) {
            console.error('Error fetching asset:', err);
            res.status(500).json({ error: 'Failed to fetch asset' });
            return;
        }
        if (results.length === 0) {
            res.status(404).json({ error: 'Asset not found' });
            return;
        }
        res.json(results[0]);
    });
});

app.delete('/api/assets/:id', (req, res) => {
    const assetId = req.params.id;
    
    // Check if asset is being referenced by other tables (transfers, etc.)
    const checkReferencesQuery = 'SELECT COUNT(*) as count FROM transfers WHERE asset_id = ?';
    
    db.query(checkReferencesQuery, [assetId], (err, refResults) => {
        if (err) {
            console.error('Error checking asset references:', err);
            res.status(500).json({ error: 'Failed to check asset references' });
            return;
        }
        
        const referenceCount = refResults[0].count;
        
        if (referenceCount > 0) {
            res.status(400).json({ 
                error: `Cannot delete asset. It is referenced by ${referenceCount} transfer(s). Please remove these references first.`,
                referenceCount: referenceCount
            });
            return;
        }
        
        // First get the asset to delete its image if exists
        const getQuery = 'SELECT image_url FROM assets WHERE id = ?';
        db.query(getQuery, [assetId], (err, results) => {
            if (err) {
                console.error('Error fetching asset:', err);
                res.status(500).json({ error: 'Failed to fetch asset details' });
                return;
            }
            
            if (results.length === 0) {
                res.status(404).json({ error: 'Asset not found' });
                return;
            }
            
            // Delete the asset from database
            const deleteQuery = 'DELETE FROM assets WHERE id = ?';
            db.query(deleteQuery, [assetId], (err, result) => {
                if (err) {
                    console.error('Error deleting asset:', err);
                    console.error('Full error details:', err);
                    res.status(500).json({ error: 'Failed to delete asset: ' + err.message });
                    return;
                }
                
                // If asset had an image, delete it from filesystem
                if (results[0].image_url) {
                    const imagePath = path.join(__dirname, 'public', results[0].image_url);
                    fs.unlink(imagePath, (err) => {
                        if (err) console.error('Error deleting asset image:', err);
                    });
                }
                
                console.log('Asset deleted successfully, ID:', assetId);
                res.json({ message: 'Asset deleted successfully' });
            });
        });
    });
});

// Categories API
app.get('/api/categories', (req, res) => {
    const query = 'SELECT * FROM categories ORDER BY name';
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching categories:', err);
            res.status(500).json({ error: 'Failed to fetch categories' });
            return;
        }
        res.json(results);
    });
});

app.post('/api/categories', (req, res) => {
    const { name, description } = req.body;
    
    if (!name) {
        res.status(400).json({ error: 'Category name is required' });
        return;
    }

    const query = 'INSERT INTO categories (name, description) VALUES (?, ?)';
    
    db.query(query, [name, description || null], (err, result) => {
        if (err) {
            console.error('Error creating category:', err);
            res.status(500).json({ error: 'Failed to create category' });
            return;
        }
        
        // Fetch the newly created category
        db.query('SELECT * FROM categories WHERE id = ?', [result.insertId], (err, results) => {
            if (err || results.length === 0) {
                res.status(201).json({ 
                    id: result.insertId,
                    name,
                    description,
                    created_at: new Date()
                });
            } else {
                res.status(201).json(results[0]);
            }
        });
    });
});

app.get('/api/categories/:id', (req, res) => {
    const query = 'SELECT * FROM categories WHERE id = ?';
    
    db.query(query, [req.params.id], (err, results) => {
        if (err) {
            console.error('Error fetching category:', err);
            res.status(500).json({ error: 'Failed to fetch category' });
            return;
        }
        if (results.length === 0) {
            res.status(404).json({ error: 'Category not found' });
            return;
        }
        res.json(results[0]);
    });
});

app.put('/api/categories/:id', (req, res) => {
    const { name, description } = req.body;
    
    if (!name) {
        res.status(400).json({ error: 'Category name is required' });
        return;
    }

    const query = 'UPDATE categories SET name = ?, description = ? WHERE id = ?';
    
    db.query(query, [name, description || null, req.params.id], (err) => {
        if (err) {
            console.error('Error updating category:', err);
            res.status(500).json({ error: 'Failed to update category' });
            return;
        }
        
        // Fetch the updated category
        db.query('SELECT * FROM categories WHERE id = ?', [req.params.id], (err, results) => {
            if (err || results.length === 0) {
                res.status(404).json({ error: 'Category not found after update' });
            } else {
                res.json(results[0]);
            }
        });
    });
});

app.delete('/api/categories/:id', (req, res) => {
    const categoryId = req.params.id;
    
    // First check if category is being used by any assets
    const checkQuery = 'SELECT COUNT(*) as count FROM assets WHERE category_id = ?';
    
    db.query(checkQuery, [categoryId], (err, results) => {
        if (err) {
            console.error('Error checking category usage:', err);
            res.status(500).json({ error: 'Failed to check category usage' });
            return;
        }
        
        const assetCount = results[0].count;
        
        if (assetCount > 0) {
            // Get list of assets using this category for reference
            const assetQuery = 'SELECT id, name FROM assets WHERE category_id = ? LIMIT 5';
            db.query(assetQuery, [categoryId], (err, assets) => {
                if (err) {
                    console.error('Error fetching asset details:', err);
                    res.status(400).json({ 
                        error: `Cannot delete category. It is being used by ${assetCount} asset(s). Please reassign these assets to another category first.`,
                        assetCount: assetCount,
                        affectedAssets: []
                    });
                    return;
                }
                
                const assetNames = assets ? assets.map(a => a.name).join(', ') : '';
                res.status(400).json({ 
                    error: `Cannot delete category. It is being used by ${assetCount} asset(s)${assetNames ? ` (${assetNames}${assetCount > 5 ? '...' : ''})` : ''}. Please reassign these assets to another category first.`,
                    assetCount: assetCount,
                    affectedAssets: assets || []
                });
            });
            return;
        }
        
        // If no assets are using this category, proceed with deletion
        const deleteQuery = 'DELETE FROM categories WHERE id = ?';
        
        db.query(deleteQuery, [categoryId], (err, result) => {
            if (err) {
                console.error('Error deleting category:', err);
                console.error('Full error details:', err);
                res.status(500).json({ error: 'Failed to delete category: ' + err.message });
                return;
            }
            
            if (result.affectedRows === 0) {
                res.status(404).json({ error: 'Category not found' });
                return;
            }
            
            console.log('Category deleted successfully, ID:', categoryId);
            res.status(200).json({ message: 'Category deleted successfully' });
        });
    });
});

app.get('/api/orders', (req, res) => {
    const query = `
        SELECT 
            o.*, d.name as department_name, e.name as requester_name, s.name as supplier_name
        FROM orders o
        LEFT JOIN departments d ON o.department_id = d.id
        LEFT JOIN employees e ON o.requested_by = e.id
        LEFT JOIN suppliers s ON o.supplier_id = s.id
        ORDER BY o.order_date DESC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching orders:', err);
            res.status(500).json({ error: 'Failed to fetch orders' });
            return;
        }
        res.json(results);
    });
});

app.post('/api/orders', (req, res) => {
    const {
        order_date,
        department_id,
        requested_by,
        supplier_id,
        status,
        vat_type,
        subtotal,
        vat_amount,
        total_amount,
        items
    } = req.body;

    // Generate order number (you can customize this format)
    const orderNumber = 'ORD-' + Date.now();

    const orderQuery = `
        INSERT INTO orders (
            order_number, order_date, department_id, requested_by, supplier_id,
            status, vat_type, subtotal, vat_amount, total_amount
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const orderValues = [
        orderNumber, order_date, department_id, requested_by, supplier_id,
        status, vat_type, subtotal, vat_amount, total_amount
    ];

    db.beginTransaction(err => {
        if (err) {
            console.error('Error starting transaction:', err);
            res.status(500).json({ error: 'Failed to create order' });
            return;
        }

        // Insert order
        db.query(orderQuery, orderValues, (err, result) => {
            if (err) {
                return db.rollback(() => {
                    console.error('Error creating order:', err);
                    res.status(500).json({ error: 'Failed to create order' });
                });
            }

            const orderId = result.insertId;

            // Insert order items
            const itemQuery = `
                INSERT INTO order_items (order_id, name, quantity, unit_price)
                VALUES ?
            `;

            const itemValues = items.map(item => [
                orderId,
                item.name,
                item.quantity,
                item.unit_price
            ]);

            db.query(itemQuery, [itemValues], err => {
                if (err) {
                    return db.rollback(() => {
                        console.error('Error creating order items:', err);
                        res.status(500).json({ error: 'Failed to create order items' });
                    });
                }

                db.commit(err => {
                    if (err) {
                        return db.rollback(() => {
                            console.error('Error committing transaction:', err);
                            res.status(500).json({ error: 'Failed to create order' });
                        });
                    }
                    res.json({ message: 'Order created successfully', orderId });
                });
            });
        });
    });
});

app.get('/api/orders/:id', (req, res) => {
    const orderId = req.params.id;
    const orderQuery = `
        SELECT o.*, d.name as department_name, e.name as requester_name, s.name as supplier_name
        FROM orders o
        LEFT JOIN departments d ON o.department_id = d.id
        LEFT JOIN employees e ON o.requested_by = e.id
        LEFT JOIN suppliers s ON o.supplier_id = s.id
        WHERE o.id = ?
    `;
    
    db.query(orderQuery, [orderId], (err, orders) => {
        if (err) {
            console.error('Error fetching order:', err);
            res.status(500).json({ error: 'Failed to fetch order' });
            return;
        }
        
        if (orders.length === 0) {
            res.status(404).json({ error: 'Order not found' });
            return;
        }
        
        const order = orders[0];
        
        // Get order items
        const itemsQuery = 'SELECT * FROM order_items WHERE order_id = ?';
        db.query(itemsQuery, [orderId], (err, items) => {
            if (err) {
                console.error('Error fetching order items:', err);
                res.status(500).json({ error: 'Failed to fetch order items' });
                return;
            }
            
            order.items = items;
            res.json(order);
        });
    });
});

app.put('/api/orders/:id', (req, res) => {
    const orderId = req.params.id;
    const {
        order_date,
        department_id,
        requested_by,
        supplier_id,
        status,
        vat_type,
        subtotal,
        vat_amount,
        total_amount,
        items
    } = req.body;

    const orderQuery = `
        UPDATE orders
        SET order_date = ?, department_id = ?, requested_by = ?, supplier_id = ?,
            status = ?, vat_type = ?, subtotal = ?, vat_amount = ?, total_amount = ?
        WHERE id = ?
    `;

    const orderValues = [
        order_date, department_id, requested_by, supplier_id,
        status, vat_type, subtotal, vat_amount, total_amount,
        orderId
    ];

    db.beginTransaction(err => {
        if (err) {
            console.error('Error starting transaction:', err);
            res.status(500).json({ error: 'Failed to update order' });
            return;
        }

        // Update order
        db.query(orderQuery, orderValues, err => {
            if (err) {
                return db.rollback(() => {
                    console.error('Error updating order:', err);
                    res.status(500).json({ error: 'Failed to update order' });
                });
            }

            // Delete existing items
            const deleteItemsQuery = 'DELETE FROM order_items WHERE order_id = ?';
            db.query(deleteItemsQuery, [orderId], err => {
                if (err) {
                    return db.rollback(() => {
                        console.error('Error deleting order items:', err);
                        res.status(500).json({ error: 'Failed to update order' });
                    });
                }

                // Insert new items
                const itemQuery = `
                    INSERT INTO order_items (order_id, name, quantity, unit_price)
                    VALUES ?
                `;

                const itemValues = items.map(item => [
                    orderId,
                    item.name,
                    item.quantity,
                    item.unit_price
                ]);

                db.query(itemQuery, [itemValues], err => {
                    if (err) {
                        return db.rollback(() => {
                            console.error('Error updating order items:', err);
                            res.status(500).json({ error: 'Failed to update order items' });
                        });
                    }

                    db.commit(err => {
                        if (err) {
                            return db.rollback(() => {
                                console.error('Error committing transaction:', err);
                                res.status(500).json({ error: 'Failed to update order' });
                            });
                        }
                        res.json({ message: 'Order updated successfully' });
                    });
                });
            });
        });
    });
});

app.get('/api/orders/recent-activity', (req, res) => {
    const query = `
        SELECT 
            o.order_number,
            o.status,
            o.order_date as date,
            d.name as department_name,
            CASE 
                WHEN o.status = 'Completed' THEN 'Order Completed'
                WHEN o.status = 'Approved' THEN 'Order Approved'
                WHEN o.status = 'Rejected' THEN 'Order Rejected'
                ELSE 'Status Updated'
            END as action,
            o.comments
        FROM orders o
        LEFT JOIN departments d ON o.department_id = d.id
        WHERE o.status_updated_at IS NOT NULL
        ORDER BY o.status_updated_at DESC
        LIMIT 10
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching recent activity:', err);
            res.status(500).json({ error: 'Failed to fetch recent activity' });
            return;
        }
        res.json(results);
    });
});

app.get('/api/claims', (req, res) => {
    db.query('SELECT * FROM claims', (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

app.get('/api/supplies', (req, res) => {
    db.query('SELECT * FROM supplies', (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Get all suppliers
app.get('/api/suppliers', (req, res) => {
    const query = `
        SELECT id, name, email, phone, address 
        FROM suppliers 
        ORDER BY id ASC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching suppliers:', err);
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Create new supplier
app.post('/api/suppliers', async (req, res) => {
    const { name, contact_person, email, phone, address } = req.body;
    const query = 'INSERT INTO suppliers (name, contact_person, email, phone, address, status, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())';
    
    try {
        await resetSupplierAutoIncrement();
        const [result] = await db.promise().query(query, [name || '', contact_person || name || '', email || '', phone || '', address || '', 'active']);
        const [newSupplier] = await db.promise().query('SELECT * FROM suppliers WHERE id = ?', [result.insertId]);
        res.status(201).json(newSupplier[0]);
    } catch (err) {
        console.error('Error creating supplier:', err);
        res.status(500).json({ error: 'Failed to create supplier', details: err.message });
    }
});

// Get single supplier
app.get('/api/suppliers/:id', (req, res) => {
    const query = 'SELECT * FROM suppliers WHERE id = ?';
    
    db.query(query, [req.params.id], (err, results) => {
        if (err) {
            console.error('Error fetching supplier:', err);
            res.status(500).json({ error: 'Failed to fetch supplier', details: err.message });
            return;
        }
        if (results.length === 0) {
            res.status(404).json({ error: 'Supplier not found' });
            return;
        }
        res.json(results[0]);
    });
});

// Update supplier
app.put('/api/suppliers/:id', (req, res) => {
    const { name, contact_person, email, phone, address } = req.body;
    const query = 'UPDATE suppliers SET name = ?, contact_person = ?, email = ?, phone = ?, address = ? WHERE id = ?';
    
    db.query(query, [name || '', contact_person || name || '', email || '', phone || '', address || '', req.params.id], (err, result) => {
        if (err) {
            console.error('Error updating supplier:', err);
            res.status(500).json({ error: 'Failed to update supplier', details: err.message });
            return;
        }
        db.query('SELECT * FROM suppliers WHERE id = ?', [req.params.id], (err, results) => {
            if (err) {
                console.error('Error fetching updated supplier:', err);
                res.status(200).json({ id: req.params.id, name, contact_person, email, phone, address });
                return;
            }
            res.status(200).json(results[0]);
        });
    });
});

// Delete supplier
app.delete('/api/suppliers/:id', async (req, res) => {
    const supplierId = req.params.id;
    
    try {
        // Check if supplier is being referenced by other tables
        const [refResults] = await db.promise().query(
            'SELECT COUNT(*) as count FROM assets WHERE supplier_id = ?',
            [supplierId]
        );
        
        const referenceCount = refResults[0].count;
        
        if (referenceCount > 0) {
            res.status(400).json({ 
                error: `Cannot delete supplier. It is referenced by ${referenceCount} asset(s). Please remove these references first.`,
                referenceCount: referenceCount
            });
            return;
        }
        
        // If no references, proceed with deletion
        const [result] = await db.promise().query('DELETE FROM suppliers WHERE id = ?', [supplierId]);
        
        if (result.affectedRows === 0) {
            res.status(404).json({ error: 'Supplier not found' });
            return;
        }
        
        console.log('Supplier deleted successfully, ID:', supplierId);
        res.json({ message: 'Supplier deleted successfully' });
    } catch (error) {
        console.error('Error deleting supplier:', error);
        res.status(500).json({ error: 'Failed to delete supplier: ' + error.message });
    }
});

// IT Orders API Endpoints

// Get all IT orders
app.get('/api/it-orders', async (req, res) => {
    try {
        // First check if table exists
        const [tables] = await db.promise().query('SHOW TABLES LIKE "it_orders"');
        if (tables.length === 0) {
            await ensureITOrdersTable();
        }

        const [orders] = await db.promise().query(`
            SELECT o.*, s.name as supplier_name, 
                   CASE 
                       WHEN o.model IS NOT NULL AND o.model != '' THEN o.model
                       WHEN o.notes IS NOT NULL AND o.notes != '' THEN o.notes
                       ELSE NULL
                   END as model_name
            FROM it_orders o
            LEFT JOIN suppliers s ON o.supplier_id = s.id
            ORDER BY o.created_at DESC
        `);
        res.json(orders);
    } catch (err) {
        console.error('Error fetching IT orders:', err);
        res.status(500).json({ error: 'Failed to fetch IT orders' });
    }
});

// IT Assets API

// Get all IT assets
app.get('/api/it-assets', async (req, res) => {
    try {
        const [assets] = await db.promise().query(
            `SELECT a.*, 
                b.name as branch_name, 
                sb.subBranchName as sub_branch_name, 
                d.name as department_name,
                COALESCE(e.name, '') as assigned_to_name
             FROM it_assets a 
             LEFT JOIN branches b ON a.branch_id = b.id 
             LEFT JOIN sub_branches sb ON a.sub_branch_id = sb.id 
             LEFT JOIN departments d ON a.department_id = d.id
             LEFT JOIN employees e ON a.assigned_to = e.id
             ORDER BY a.id DESC`
        );
        res.json(assets);
    } catch (err) {
        console.error('Error fetching IT assets:', err);
        res.status(500).json({ error: 'Failed to fetch IT assets' });
    }
});

// Get single IT asset
app.get('/api/it-assets/:id', async (req, res) => {
    try {
        const [assets] = await db.promise().query(
            'SELECT * FROM it_assets WHERE id = ?',
            [req.params.id]
        );
        
        if (assets.length === 0) {
            res.status(404).json({ error: 'Asset not found' });
            return;
        }
        
        res.json(assets[0]);
    } catch (err) {
        console.error('Error fetching IT asset:', err);
        res.status(500).json({ error: 'Failed to fetch IT asset' });
    }
});

// Create new IT asset
app.post('/api/it-assets', async (req, res) => {
    try {
        const { 
            invoice_number, name, type, status, 
            branch_id, sub_branch_id, department_id,
            price, purchase_date, notes 
        } = req.body;

        console.log('Received asset data:', req.body);

        if (!name) {
            res.status(400).json({ error: 'Asset name is required' });
            return;
        }

        // First, let's check if the table exists and its structure
        const [columns] = await db.promise().query('SHOW COLUMNS FROM it_assets');
        console.log('Table columns:', columns.map(c => c.Field));

        const [result] = await db.promise().query(
            `INSERT INTO it_assets (
                invoice_number, name, type, status,
                branch_id, sub_branch_id, department_id,
                price, purchase_date, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                invoice_number, name, type, status || 'Available',
                branch_id || null, sub_branch_id || null, department_id || null,
                price || null, purchase_date || null, notes || null
            ]
        );

        console.log('Insert successful, fetching new asset...');

        const [newAsset] = await db.promise().query(
            `SELECT a.*, 
                    COALESCE(e.name, '') as assigned_to_name,
                    COALESCE(b.name, '') as branch_name,
                    COALESCE(d.name, '') as department_name
             FROM it_assets a
             LEFT JOIN employees e ON a.assigned_to = e.id
             LEFT JOIN branches b ON a.branch_id = b.id
             LEFT JOIN departments d ON a.department_id = d.id
             WHERE a.id = ?`, 
            [result.insertId]
        );
        res.status(201).json(newAsset[0]);
    } catch (err) {
        console.error('Error creating IT asset:', err);
        res.status(500).json({ error: 'Failed to create IT asset: ' + err.message });
    }
});

// Update IT asset
app.put('/api/it-assets/:id', async (req, res) => {
    try {
        const { 
            invoice_number, name, type, status,
            branch_id, sub_branch_id, department_id,
            price, purchase_date, notes 
        } = req.body;

        if (!name) {
            res.status(400).json({ error: 'Asset name is required' });
            return;
        }

        await db.promise().query(
            `UPDATE it_assets SET 
                invoice_number = ?, name = ?, type = ?, status = ?,
                branch_id = ?, sub_branch_id = ?, department_id = ?,
                price = ?, purchase_date = ?, notes = ?
            WHERE id = ?`,
            [
                invoice_number, name, type, status || 'Available',
                branch_id || null, sub_branch_id || null, department_id || null,
                price || null, purchase_date || null, notes || null,
                req.params.id
            ]
        );

        const [updatedAsset] = await db.promise().query('SELECT * FROM it_assets WHERE id = ?', [req.params.id]);
        res.json(updatedAsset[0]);
    } catch (err) {
        console.error('Error updating IT asset:', err);
        res.status(500).json({ error: 'Failed to update IT asset: ' + err.message });
    }
});

// Delete IT asset
app.delete('/api/it-assets/:id', async (req, res) => {
    try {
        const [result] = await db.promise().query('DELETE FROM it_assets WHERE id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            res.status(404).json({ error: 'Asset not found' });
            return;
        }
        
        res.json({ message: 'Asset deleted successfully' });
    } catch (err) {
        console.error('Error deleting IT asset:', err);
        res.status(500).json({ error: 'Failed to delete IT asset: ' + err.message });
    }
});

// Assign IT asset to employee
app.post('/api/it-assets/:id/assign', async (req, res) => {
    try {
        const { employee_id } = req.body;
        
        if (!employee_id) {
            res.status(400).json({ error: 'Employee ID is required' });
            return;
        }

        await db.promise().query(
            'UPDATE it_assets SET assigned_to = ?, status = ? WHERE id = ?',
            [employee_id, 'Assigned', req.params.id]
        );

        const [updatedAsset] = await db.promise().query(
            `SELECT a.*, e.name as assigned_to_name 
             FROM it_assets a 
             LEFT JOIN employees e ON a.assigned_to = e.id 
             WHERE a.id = ?`,
            [req.params.id]
        );

        res.json(updatedAsset[0]);
    } catch (err) {
        console.error('Error assigning IT asset:', err);
        res.status(500).json({ error: 'Failed to assign IT asset: ' + err.message });
    }
});

// Reset IT orders IDs
async function resetITOrderIds() {
    try {
        const [orders] = await db.promise().query('SELECT * FROM it_orders ORDER BY id');
        
        // Disable foreign key checks
        await db.promise().query('SET FOREIGN_KEY_CHECKS=0');
        
        // Comment out the drop table to preserve data
        // await db.promise().query('DROP TABLE IF EXISTS it_orders');
        await db.promise().query(`
            CREATE TABLE IF NOT EXISTS it_orders (
                id INT PRIMARY KEY AUTO_INCREMENT,
                invoice_number VARCHAR(50) NOT NULL,
                asset_name VARCHAR(100) NOT NULL,
                quantity INT NOT NULL DEFAULT 1,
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
        
        // Re-enable foreign key checks
        await db.promise().query('SET FOREIGN_KEY_CHECKS=1');
        
        // Re-insert the data with sequential IDs
        for (const order of orders) {
            await db.promise().query(
                'INSERT INTO it_orders SET ?',
                {
                    invoice_number: order.invoice_number,
                    asset_name: order.asset_name,
                    asset_type: order.asset_type,
                    status: order.status,
                    department_id: order.department_id,
                    branch_id: order.branch_id,
                    sub_branch_id: order.sub_branch_id,
                    assigned_to: order.assigned_to,
                    purchase_date: order.purchase_date,
                    price: order.price,
                    stock_type: order.stock_type,
                    notes: order.notes,
                    created_at: order.created_at,
                    updated_at: order.updated_at
                }
            );
        }
        
        console.log('IT orders IDs reset successfully');
    } catch (err) {
        console.error('Error resetting IT orders IDs:', err);
    }
}

// Create new IT order
// Debug: Check table structure
app.get('/api/debug/it-orders-structure', async (req, res) => {
    try {
        const [rows] = await db.promise().query('DESCRIBE it_orders');
        res.json(rows);
    } catch (error) {
        console.error('Error getting table structure:', error);
        res.status(500).json({ error: error.message });
    }
});

// Route to check table structure
app.get('/api/check-it-orders-table', async (req, res) => {
    try {
        const [rows] = await db.promise().query('DESCRIBE it_orders');
        res.json(rows);
    } catch (error) {
        console.error('Error checking table:', error);
        res.status(500).json({ error: error.message });
    }
});

// Create it_orders table if it doesn't exist
async function ensureITOrdersTable() {
    try {
        // Check if table exists first, don't drop it
        const [tables] = await db.promise().query('SHOW TABLES LIKE "it_orders"');
        if (tables.length === 0) {
            await db.promise().query(`
                CREATE TABLE it_orders (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    invoice_number VARCHAR(50) NOT NULL,
                    asset_name VARCHAR(100) NOT NULL,
                    asset_type VARCHAR(50),
                    model VARCHAR(100),
                    status ENUM('Available', 'Assigned', 'In Maintenance', 'Disposed') DEFAULT 'Available',
                    department_id INT,
                    branch_id INT,
                    sub_branch_id INT,
                    assigned_to INT,
                    assigned_by VARCHAR(100),
                    supplier_id INT,
                    quantity INT DEFAULT 1,
                    purchase_date DATE,
                    price DECIMAL(10,2),
                stock_type ENUM('Hardware', 'Software', 'Other'),
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (department_id) REFERENCES departments(id),
                FOREIGN KEY (branch_id) REFERENCES branches(id),
                FOREIGN KEY (sub_branch_id) REFERENCES sub_branches(id),
                FOREIGN KEY (assigned_to) REFERENCES employees(id),
                FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
            )
        `);
            console.log('IT orders table created successfully');
        } else {
            console.log('IT orders table already exists');
        }
    } catch (error) {
        console.error('Error ensuring IT orders table:', error);
    }
}

ensureITOrdersTable();

app.post('/api/it-orders', async (req, res) => {
    try {
        const { 
            invoice_number,
            asset_name,
            quantity,
            asset_type,
            model,
            status,
            department_id,
            branch_id,
            sub_branch_id,
            assigned_to,
            assigned_by,
            supplier_id,
            purchase_date,
            price,
            stock_type,
            notes
        } = req.body;

        if (!invoice_number || !asset_name) {
            return res.status(400).json({ error: 'Invoice number and asset name are required' });
        }

        const query = `
            INSERT INTO it_orders (
                invoice_number,
                asset_name,
                quantity, 
                asset_type,
                model,
                status,
                assigned_by,
                supplier_id,
                price,
                stock_type
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        const values = [
            invoice_number,
            asset_name,
            quantity || 1,
            asset_type,
            model || null,
            status || 'Available',
            assigned_by || null,
            supplier_id || null,
            price || null,
            stock_type || null
        ];

        const [result] = await db.promise().query(query, values);
        res.json({ 
            message: 'IT order created successfully', 
            id: result.insertId 
        });
    } catch (error) {
        console.error('Error creating IT order:', error);
        res.status(500).json({ error: `Failed to create IT order: ${error.message}` });
    }
});

// Get all IT orders
app.get('/api/it-orders', async (req, res) => {
    try {
        // First check if table exists
        const [tables] = await db.promise().query('SHOW TABLES LIKE "it_orders"');
        if (tables.length === 0) {
            // Create table if it doesn't exist
            await db.promise().query(`
                CREATE TABLE IF NOT EXISTS it_orders (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    invoice_number VARCHAR(100),
                    itemName VARCHAR(100) NOT NULL,
                    model VARCHAR(100),
                    type VARCHAR(50),
                    quantity INT DEFAULT 1,
                    supplier VARCHAR(100),
                    price DECIMAL(10,2),
                    assignedBy VARCHAR(100),
                    status VARCHAR(50) DEFAULT 'pending',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Created it_orders table');
        }

        const [orders] = await db.promise().query('SELECT * FROM it_orders ORDER BY id');
        console.log('Fetched orders:', orders);
        res.json(orders);
    } catch (err) {
        console.error('Error fetching IT orders:', err);
        res.status(500).json({ error: 'Failed to fetch IT orders: ' + err.message });
    }
});

// Get single IT order
app.get('/api/it-orders/:id', async (req, res) => {
    try {
        const [orders] = await db.promise().query('SELECT * FROM it_orders WHERE id = ?', [req.params.id]);
        if (orders.length === 0) {
            res.status(404).json({ error: 'IT order not found' });
            return;
        }
        res.json(orders[0]);
    } catch (err) {
        console.error('Error fetching IT order:', err);
        res.status(500).json({ error: 'Failed to fetch IT order' });
    }
});

// Update IT order status
app.put('/api/it-orders/:id/status', async (req, res) => {
    const { status } = req.body;
    
    try {
        await db.promise().query('UPDATE it_orders SET status = ? WHERE id = ?', [status, req.params.id]);
        const [updatedOrder] = await db.promise().query('SELECT * FROM it_orders WHERE id = ?', [req.params.id]);
        res.json(updatedOrder[0]);
    } catch (err) {
        console.error('Error updating IT order status:', err);
        res.status(500).json({ error: 'Failed to update IT order status' });
    }
});

// Delete IT order
app.delete('/api/it-orders/:id', async (req, res) => {
    try {
        await db.promise().query('DELETE FROM it_orders WHERE id = ?', [req.params.id]);
        res.json({ message: 'IT order deleted successfully' });
    } catch (err) {
        console.error('Error deleting IT order:', err);
        res.status(500).json({ error: 'Failed to delete IT order' });
    }
});

// Sub-branches API Endpoints

// Get all sub-branches
app.get('/api/sub-branches', async (req, res) => {
    try {
        const [branches] = await db.promise().query(`
            SELECT 
                id,
                mainBranch as mainBranch,
                subBranchName as subBranchName,
                created_at
            FROM sub_branches 
            ORDER BY mainBranch, subBranchName
        `);
        res.json(branches);
    } catch (err) {
        console.error('Error fetching sub-branches:', err);
        res.status(500).json({ error: 'Failed to fetch sub-branches' });
    }
});

// Create new sub-branch
app.post('/api/sub-branches', async (req, res) => {
    const { mainBranch, subBranchName } = req.body;
    
    try {
        const [result] = await db.promise().query(
            'INSERT INTO sub_branches (mainBranch, subBranchName) VALUES (?, ?)',
            [mainBranch, subBranchName]
        );
        
        const [newBranch] = await db.promise().query('SELECT * FROM sub_branches WHERE id = ?', [result.insertId]);
        res.status(201).json(newBranch[0]);
    } catch (err) {
        console.error('Error creating sub-branch:', err);
        res.status(500).json({ error: 'Failed to create sub-branch' });
    }
});

// Get single sub-branch
app.get('/api/sub-branches/:id', async (req, res) => {
    try {
        const [branches] = await db.promise().query('SELECT * FROM sub_branches WHERE id = ?', [req.params.id]);
        if (branches.length === 0) {
            res.status(404).json({ error: 'Sub-branch not found' });
            return;
        }
        res.json(branches[0]);
    } catch (err) {
        console.error('Error fetching sub-branch:', err);
        res.status(500).json({ error: 'Failed to fetch sub-branch' });
    }
});

// Update sub-branch
app.put('/api/sub-branches/:id', async (req, res) => {
    const { mainBranch, subBranchName } = req.body;
    
    try {
        await db.promise().query(
            'UPDATE sub_branches SET mainBranch = ?, subBranchName = ? WHERE id = ?',
            [mainBranch, subBranchName, req.params.id]
        );
        
        const [updatedBranch] = await db.promise().query('SELECT * FROM sub_branches WHERE id = ?', [req.params.id]);
        if (updatedBranch.length === 0) {
            res.status(404).json({ error: 'Sub-branch not found' });
            return;
        }
        res.json(updatedBranch[0]);
    } catch (err) {
        console.error('Error updating sub-branch:', err);
        res.status(500).json({ error: 'Failed to update sub-branch' });
    }
});

// Delete sub-branch
app.delete('/api/sub-branches/:id', async (req, res) => {
    try {
        const [result] = await db.promise().query('DELETE FROM sub_branches WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) {
            res.status(404).json({ error: 'Sub-branch not found' });
            return;
        }
        res.json({ message: 'Sub-branch deleted successfully' });
    } catch (err) {
        console.error('Error deleting sub-branch:', err);
        res.status(500).json({ error: 'Failed to delete sub-branch' });
    }
});

// Get warehouse assets
app.get('/api/warehouse-assets', (req, res) => {
    const query = `
        SELECT a.*, b.name as branch_name
        FROM assets a
        LEFT JOIN branches b ON a.branch_id = b.id
        ORDER BY a.name
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching warehouse assets:', err);
            res.status(500).json({ error: 'Failed to fetch warehouse assets' });
            return;
        }
        res.json(results);
    });
});

// Get all transfers
app.get('/api/transfers', (req, res) => {
    const query = `
        SELECT t.*, a.name as asset_name, a.type as asset_type,
               fb.name as from_branch_name,
               tb.name as to_branch_name,
               d.name as to_department_name
        FROM transfers t
        LEFT JOIN assets a ON t.asset_id = a.id
        LEFT JOIN branches fb ON t.from_branch_id = fb.id
        LEFT JOIN branches tb ON t.to_branch_id = tb.id
        LEFT JOIN departments d ON t.to_department_id = d.id
        ORDER BY t.transfer_date DESC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching transfers:', err);
            res.status(500).json({ error: 'Failed to fetch transfers' });
            return;
        }
        
        // Debug log to check what we're returning
        console.log('Transfers API response:', results.length, 'records');
        if (results.length > 0) {
            console.log('Sample transfer:', results[0]);
        }
        
        res.json(results);
    });
});

// Get single transfer
app.get('/api/transfers/:id', (req, res) => {
    const transferId = req.params.id;
    const query = `
        SELECT t.*, a.name as asset_name,
               fb.name as from_branch_name,
               tb.name as to_branch_name,
               d.name as to_department_name
        FROM transfers t
        LEFT JOIN assets a ON t.asset_id = a.id
        LEFT JOIN branches fb ON t.from_branch_id = fb.id
        LEFT JOIN branches tb ON t.to_branch_id = tb.id
        LEFT JOIN departments d ON t.to_department_id = d.id
        WHERE t.id = ?
    `;
    
    db.query(query, [transferId], (err, results) => {
        if (err) {
            console.error('Error fetching transfer:', err);
            res.status(500).json({ error: 'Failed to fetch transfer' });
            return;
        }
        
        if (results.length === 0) {
            res.status(404).json({ error: 'Transfer not found' });
            return;
        }
        
        res.json(results[0]);
    });
});

// Create new transfer
app.post('/api/transfers', (req, res) => {
    const {
        transfer_date,
        asset_id,
        from_branch_id,
        to_branch_id,
        to_department_id,
        notes,
        status
    } = req.body;

    // Generate transfer ID (you can customize this format)
    const transferId = 'TRF-' + Date.now();

    const query = `
        INSERT INTO transfers (
            transfer_id, transfer_date, asset_id, from_branch_id,
            to_branch_id, to_department_id, notes, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        transferId, transfer_date, asset_id, from_branch_id,
        to_branch_id, to_department_id, notes, status
    ];

    db.beginTransaction(err => {
        if (err) {
            console.error('Error starting transaction:', err);
            res.status(500).json({ error: 'Failed to create transfer' });
            return;
        }

        // Insert transfer record
        db.query(query, values, (err, result) => {
            if (err) {
                return db.rollback(() => {
                    console.error('Error creating transfer:', err);
                    res.status(500).json({ error: 'Failed to create transfer' });
                });
            }

            // Update asset location status
            const updateAssetQuery = `
                UPDATE assets
                SET branch_id = ?, department_id = ?
                WHERE id = ?
            `;

            db.query(updateAssetQuery, [to_branch_id, to_department_id, asset_id], err => {
                if (err) {
                    return db.rollback(() => {
                        console.error('Error updating asset location:', err);
                        res.status(500).json({ error: 'Failed to update asset location' });
                    });
                }

                db.commit(err => {
                    if (err) {
                        return db.rollback(() => {
                            console.error('Error committing transaction:', err);
                            res.status(500).json({ error: 'Failed to create transfer' });
                        });
                    }
                    res.json({ message: 'Transfer created successfully', transferId });
                });
            });
        });
    });
});

// Cancel transfer
app.put('/api/transfers/:id/cancel', (req, res) => {
    const transferId = req.params.id;

    db.beginTransaction(err => {
        if (err) {
            console.error('Error starting transaction:', err);
            res.status(500).json({ error: 'Failed to cancel transfer' });
            return;
        }

        // Get transfer details
        const getTransferQuery = 'SELECT * FROM transfers WHERE id = ?';
        db.query(getTransferQuery, [transferId], (err, transfers) => {
            if (err) {
                return db.rollback(() => {
                    console.error('Error fetching transfer:', err);
                    res.status(500).json({ error: 'Failed to cancel transfer' });
                });
            }

            if (transfers.length === 0) {
                return db.rollback(() => {
                    res.status(404).json({ error: 'Transfer not found' });
                });
            }

            const transfer = transfers[0];

            // Update transfer status
            const updateTransferQuery = 'UPDATE transfers SET status = ? WHERE id = ?';
            db.query(updateTransferQuery, ['Cancelled', transferId], err => {
                if (err) {
                    return db.rollback(() => {
                        console.error('Error updating transfer status:', err);
                        res.status(500).json({ error: 'Failed to cancel transfer' });
                    });
                }

                // Revert asset location
                const updateAssetQuery = `
                    UPDATE assets
                    SET branch_id = ?, department_id = NULL
                    WHERE id = ?
                `;

                db.query(updateAssetQuery, [transfer.from_branch_id, transfer.asset_id], err => {
                    if (err) {
                        return db.rollback(() => {
                            console.error('Error reverting asset location:', err);
                            res.status(500).json({ error: 'Failed to revert asset location' });
                        });
                    }

                    db.commit(err => {
                        if (err) {
                            return db.rollback(() => {
                                console.error('Error committing transaction:', err);
                                res.status(500).json({ error: 'Failed to cancel transfer' });
                            });
                        }

                        res.json({ message: 'Transfer cancelled successfully' });
                    });
                });
            });
        });
    });
});

// Delete transfer
app.delete('/api/transfers/:id', (req, res) => {
    const transferId = req.params.id;
    
    const query = 'DELETE FROM transfers WHERE id = ?';
    
    db.query(query, [transferId], (err, result) => {
        if (err) {
            console.error('Error deleting transfer:', err);
            res.status(500).json({ error: 'Failed to delete transfer' });
            return;
        }
        
        if (result.affectedRows === 0) {
            res.status(404).json({ error: 'Transfer not found' });
            return;
        }
        
        res.json({ message: 'Transfer deleted successfully' });
    });
});

// Get departments by branch ID
app.get('/api/branches/:branchId/departments', (req, res) => {
    const query = `SELECT id, name FROM departments ORDER BY name`;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching departments:', err);
            res.status(500).json({ error: 'Failed to fetch departments' });
            return;
        }
        res.json(results);
    });
});

// Get all subcategories
app.get('/api/subcategories', (req, res) => {
    const query = `
        SELECT id, name 
        FROM subcategories 
        ORDER BY name
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching subcategories:', err);
            res.status(500).json({ error: 'Failed to fetch subcategories' });
            return;
        }
        res.json(results);
    });
});

// Create new subcategory
app.post('/api/subcategories', (req, res) => {
    const { name } = req.body;
    
    if (!name) {
        res.status(400).json({ error: 'Subcategory name is required' });
        return;
    }

    const query = 'INSERT INTO subcategories (name) VALUES (?)';
    
    db.query(query, [name], (err, result) => {
        if (err) {
            console.error('Error creating subcategory:', err);
            res.status(500).json({ error: 'Failed to create subcategory' });
            return;
        }
        res.status(201).json({ id: result.insertId, name });
    });
});

// Update subcategory
app.put('/api/subcategories/:id', (req, res) => {
    const { name } = req.body;
    
    if (!name) {
        res.status(400).json({ error: 'Subcategory name is required' });
        return;
    }

    const query = 'UPDATE subcategories SET name = ? WHERE id = ?';
    
    db.query(query, [name, req.params.id], (err) => {
        if (err) {
            console.error('Error updating subcategory:', err);
            res.status(500).json({ error: 'Failed to update subcategory' });
            return;
        }
        res.json({ id: req.params.id, name });
    });
});

// Delete subcategory
app.delete('/api/subcategories/:id', (req, res) => {
    const subcategoryId = req.params.id;
    
    // Check if subcategory is being referenced by other tables
    const checkReferencesQuery = 'SELECT COUNT(*) as count FROM assets WHERE subcategory_id = ?';
    
    db.query(checkReferencesQuery, [subcategoryId], (err, results) => {
        if (err) {
            console.error('Error checking subcategory references:', err);
            res.status(500).json({ error: 'Failed to check subcategory references' });
            return;
        }
        
        const referenceCount = results[0].count;
        
        if (referenceCount > 0) {
            res.status(400).json({ 
                error: `Cannot delete subcategory. It is referenced by ${referenceCount} asset(s). Please remove these references first.`,
                referenceCount: referenceCount
            });
            return;
        }
        
        // If no references, proceed with deletion
        const deleteQuery = 'DELETE FROM subcategories WHERE id = ?';
        db.query(deleteQuery, [subcategoryId], (err, result) => {
            if (err) {
                console.error('Error deleting subcategory:', err);
                res.status(500).json({ error: 'Failed to delete subcategory: ' + err.message });
                return;
            }
            
            if (result.affectedRows === 0) {
                res.status(404).json({ error: 'Subcategory not found' });
                return;
            }
            
            console.log('Subcategory deleted successfully, ID:', subcategoryId);
            res.json({ message: 'Subcategory deleted successfully' });
        });
    });
});

// Reports API Endpoints

// Branch asset reports
app.get('/api/reports/branches', (req, res) => {
    const query = `
        SELECT 
            b.id as branch_id,
            b.name as branch_name,
            COUNT(a.id) as total_assets,
            COALESCE(SUM(CAST(a.purchase_cost AS DECIMAL(10,2))), 0) as total_value,
            GROUP_CONCAT(DISTINCT c.name) as categories
        FROM branches b
        LEFT JOIN assets a ON b.id = a.branch_id
        LEFT JOIN categories c ON a.category_id = c.id
        GROUP BY b.id, b.name
        ORDER BY total_value DESC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching branch reports:', err);
            res.status(500).json({ error: 'Failed to fetch branch reports' });
            return;
        }
        res.json(results);
    });
});

// Department asset reports
app.get('/api/reports/departments', (req, res) => {
    const query = `
        SELECT 
            d.id as department_id,
            d.name as department_name,
            COUNT(a.id) as total_assets,
            COALESCE(SUM(CAST(a.purchase_cost AS DECIMAL(10,2))), 0) as total_value,
            GROUP_CONCAT(DISTINCT c.name) as categories
        FROM departments d
        LEFT JOIN assets a ON d.id = a.department_id
        LEFT JOIN categories c ON a.category_id = c.id
        GROUP BY d.id, d.name
        ORDER BY total_value DESC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching department reports:', err);
            res.status(500).json({ error: 'Failed to fetch department reports' });
            return;
        }
        res.json(results);
    });
});

// Net worth analysis
app.get('/api/reports/networth', (req, res) => {
    const query = `
        SELECT 
            b.id as branch_id,
            b.name as branch_name,
            COUNT(a.id) as total_assets,
            COALESCE(SUM(CAST(a.purchase_cost AS DECIMAL(10,2))), 0) as total_value
        FROM branches b
        LEFT JOIN assets a ON b.id = a.branch_id
        GROUP BY b.id, b.name
        ORDER BY total_value DESC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching networth reports:', err);
            res.status(500).json({ error: 'Failed to fetch networth reports' });
            return;
        }
        res.json(results);
    });
});

// Branch specific assets
app.get('/api/reports/branch-assets/:id', (req, res) => {
    const branchId = req.params.id;
    const query = `
        SELECT 
            a.name,
            a.status,
            a.purchase_date,
            a.purchase_cost,
            c.name as category_name
        FROM assets a
        LEFT JOIN categories c ON a.category_id = c.id
        WHERE a.branch_id = ?
        ORDER BY a.purchase_date DESC
    `;
    
    db.query(query, [branchId], (err, results) => {
        if (err) {
            console.error('Error fetching branch assets:', err);
            res.status(500).json({ error: 'Failed to fetch branch assets' });
            return;
        }
        res.json(results);
    });
});

// Department specific assets
app.get('/api/reports/department-assets/:id', (req, res) => {
    const departmentId = req.params.id;
    const query = `
        SELECT 
            a.name,
            a.status,
            a.purchase_date,
            a.purchase_cost,
            c.name as category_name
        FROM assets a
        LEFT JOIN categories c ON a.category_id = c.id
        WHERE a.department_id = ?
        ORDER BY a.purchase_date DESC
    `;
    
    db.query(query, [departmentId], (err, results) => {
        if (err) {
            console.error('Error fetching department assets:', err);
            res.status(500).json({ error: 'Failed to fetch department assets' });
            return;
        }
        res.json(results);
    });
});

// Get login history - all successful logins
app.get('/api/login-history', (req, res) => {
    // First check if login_history table exists
    const checkTableQuery = 'SHOW TABLES LIKE "login_history"';
    
    db.query(checkTableQuery, (err, tables) => {
        if (err) {
            console.error('Error checking login_history table:', err);
            res.status(500).json({ error: 'Database error' });
            return;
        }
        
        if (tables.length === 0) {
            // Table doesn't exist, create it
            const createTableQuery = `
                CREATE TABLE login_history (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    employee_id INT,
                    username VARCHAR(50) NOT NULL,
                    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
                )
            `;
            
            db.query(createTableQuery, (createErr) => {
                if (createErr) {
                    console.error('Error creating login_history table:', createErr);
                    res.status(500).json({ error: 'Failed to create login_history table' });
                    return;
                }
                
                // Return empty array since table was just created
                res.json([]);
            });
            return;
        }
        
        // Table exists, fetch data
        const query = `
            SELECT 
                lh.id,
                lh.username,
                lh.login_time,
                e.name as employee_name,
                e.position,
                d.name as department_name,
                b.name as branch_name
            FROM login_history lh
            LEFT JOIN employees e ON lh.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN branches b ON e.branch_id = b.id
            ORDER BY lh.login_time DESC
            LIMIT 100
        `;
        
        db.query(query, (err, results) => {
            if (err) {
                console.error('Error fetching login history:', err);
                res.status(500).json({ error: 'Failed to fetch login history' });
                return;
            }
            res.json(results);
        });
    });
});

// Start server after database initialization
db.connect(async (err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        process.exit(1);
    }
    console.log('Connected to MySQL server');

    try {
        // Initialize database
        await db.promise().query('CREATE DATABASE IF NOT EXISTS asset_management');
        await db.promise().query('USE asset_management');
        console.log('Database initialized');

        // Start server
        const PORT = 5051;
        app.listen(PORT, () => {
            console.log(`✅ Server running on port ${PORT}`);
        }).on('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                console.error(`❌ Port ${PORT} is already in use. Please free up port ${PORT} or use a different port.`);
            } else {
                console.error('❌ Server error:', err);
            }
            process.exit(1);
        });
    } catch (error) {
        console.error('Error during startup:', error);
        process.exit(1);
    }
});
