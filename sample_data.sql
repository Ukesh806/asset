USE asset_management;

-- Insert sample branches
INSERT INTO branches (name, location) VALUES
('Main Branch', 'Headquarters'),
('North Branch', 'North City'),
('South Branch', 'South City');

-- Insert sample departments
INSERT INTO departments (name, branch_id) VALUES
('IT Department', 1),
('Finance', 1),
('Operations', 2),
('HR', 1);

-- Insert sample employees
INSERT INTO employees (name, department_id, branch_id, position) VALUES
('John Doe', 1, 1, 'IT Manager'),
('Jane Smith', 2, 1, 'Finance Manager'),
('Bob Wilson', 3, 2, 'Operations Lead');

-- Insert sample assets
INSERT INTO assets (name, type, status, purchase_date, purchase_cost, assigned_to, department_id, branch_id) VALUES
('Laptop Dell XPS', 'Computer', 'Active', '2023-01-15', 1200.00, 1, 1, 1),
('HP Printer', 'Printer', 'Active', '2023-02-20', 500.00, NULL, 1, 1),
('Office Desk', 'Furniture', 'Active', '2023-03-10', 300.00, 2, 2, 1),
('MacBook Pro', 'Computer', 'Active', '2023-04-05', 2000.00, 3, 3, 2);

-- Insert sample categories
INSERT INTO categories (name) VALUES
('Office Supplies'),
('Electronics'),
('Stationery'),
('Furniture');

-- Insert sample suppliers
INSERT INTO suppliers (name, email, phone, location) VALUES
('Tech Solutions', 'sales@techsolutions.com', '123-456-7890', 'Tech City'),
('Office Depot', 'orders@officedepot.com', '234-567-8901', 'Business District'),
('Furniture Plus', 'info@furnitureplus.com', '345-678-9012', 'Industrial Area');

-- Insert sample supplies
INSERT INTO supplies (name, category_id, supplier_id, unit, quantity, reorder_level, unit_price) VALUES
('A4 Paper', 1, 2, 'Ream', 100, 20, 5.99),
('Ink Cartridge', 2, 1, 'Piece', 50, 10, 29.99),
('Office Chair', 4, 3, 'Piece', 10, 5, 199.99),
('Stapler', 3, 2, 'Piece', 30, 10, 8.99);

-- Insert sample movement history
INSERT INTO movement_history (supply_id, type, quantity, notes) VALUES
(1, 'IN', 50, 'Initial stock'),
(1, 'OUT', 10, 'IT Department request'),
(2, 'IN', 30, 'Regular restock'),
(3, 'OUT', 2, 'Finance department furniture');
