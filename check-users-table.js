const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Uki@12345',
    database: 'asset_management'
});

async function checkUsersAndEmployees() {
    try {
        console.log('Checking users table...');
        
        // Check if users table exists
        const [userTables] = await db.promise().query('SHOW TABLES LIKE "users"');
        if (userTables.length === 0) {
            console.log('Users table does not exist. Creating it...');
            
            await db.promise().query(`
                CREATE TABLE users (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    username VARCHAR(50) UNIQUE NOT NULL,
                    password VARCHAR(255) NOT NULL,
                    role VARCHAR(20) DEFAULT 'user',
                    employee_id INT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (employee_id) REFERENCES employees(id)
                )
            `);
            console.log('Users table created');
        }
        
        // Check existing users
        const [users] = await db.promise().query('SELECT * FROM users');
        console.log('Existing users:', users);
        
        // Check if 'uki' user exists
        const [ukiUser] = await db.promise().query('SELECT * FROM users WHERE username = ?', ['uki']);
        if (ukiUser.length === 0) {
            console.log('Creating uki user...');
            
            // Get first employee to link to
            const [employees] = await db.promise().query('SELECT * FROM employees LIMIT 1');
            const employeeId = employees.length > 0 ? employees[0].id : null;
            
            await db.promise().query(
                'INSERT INTO users (username, password, role, employee_id) VALUES (?, ?, ?, ?)',
                ['uki', 'uki123', 'admin', employeeId]
            );
            console.log('Uki user created with password: uki123');
        } else {
            console.log('Uki user exists:', ukiUser[0]);
        }
        
        // Create login_history table if it doesn't exist
        const [loginTables] = await db.promise().query('SHOW TABLES LIKE "login_history"');
        if (loginTables.length === 0) {
            console.log('Creating login_history table...');
            
            await db.promise().query(`
                CREATE TABLE login_history (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    employee_id INT,
                    username VARCHAR(50) NOT NULL,
                    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
                )
            `);
            console.log('Login history table created');
        }
        
        console.log('Database setup complete');
        
    } catch (error) {
        console.error('Error:', error);
    } finally {
        db.end();
    }
}

checkUsersAndEmployees();
