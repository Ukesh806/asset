USE asset_management;

-- Add sample branches
INSERT INTO branches (name, location, contact_number) VALUES 
    ('Main Branch', 'Headquarters', '+1234567890'),
    ('North Branch', 'North Location', '+0987654321');

-- Add sample departments
INSERT INTO departments (name, branch_id, head_of_department) VALUES 
    ('IT Department', 1, 'John Doe'),
    ('HR Department', 1, 'Jane Smith'),
    ('Finance Department', 2, 'Bob Johnson');

-- Add sample sub_branches
INSERT INTO sub_branches (mainBranch, subBranchName) VALUES 
    ('Main Branch', 'IT Support'),
    ('Main Branch', 'HR Operations'),
    ('North Branch', 'Finance Team');

-- Add sample employees
INSERT INTO employees (name, department_id, branch_id, position, email, phone) VALUES 
    ('John Doe', 1, 1, 'IT Manager', 'john@company.com', '+1234567890'),
    ('Jane Smith', 2, 1, 'HR Manager', 'jane@company.com', '+0987654321'),
    ('Bob Johnson', 3, 2, 'Finance Manager', 'bob@company.com', '+1122334455');

-- Add sample IT assets
INSERT INTO it_orders (invoice_number, asset_name, asset_type, status, department_id, branch_id, sub_branch_id, assigned_to, purchase_date, price, stock_type, notes) VALUES 
    ('INV001', 'Laptop', 'Hardware', 'Assigned', 1, 1, 1, 1, '2025-01-15', 1200.00, 'Hardware', 'Dell XPS 15'),
    ('INV002', 'Monitor', 'Hardware', 'Available', 2, 1, 2, NULL, '2025-02-20', 300.00, 'Hardware', '24-inch LED Monitor'),
    ('INV003', 'Software License', 'Software', 'Assigned', 3, 2, 3, 3, '2025-03-10', 150.00, 'Software', 'Office 365 Pro');
