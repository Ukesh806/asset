USE asset_management;

-- First ensure we have proper assets in the database
INSERT IGNORE INTO assets (id, name, type, status, purchase_date, purchase_cost, department_id, branch_id) VALUES
(1, 'Laptop Dell XPS', 'Computer', 'Active', '2023-01-15', 1200.00, 1, 1),
(2, 'HP Printer', 'Printer', 'Active', '2023-02-20', 500.00, 1, 1),
(3, 'Office Desk', 'Furniture', 'Active', '2023-03-10', 300.00, 2, 1),
(4, 'MacBook Pro', 'Computer', 'Active', '2023-04-05', 2000.00, 3, 2),
(5, 'Monitor Samsung', 'Monitor', 'Active', '2023-05-01', 350.00, 1, 1);

-- Clear existing transfers and insert new ones with valid asset references
DELETE FROM transfers;

-- Reset auto increment
ALTER TABLE transfers AUTO_INCREMENT = 1;

-- Insert transfers with existing asset IDs
INSERT INTO transfers (transfer_id, transfer_date, asset_id, from_branch_id, to_branch_id, to_department_id, notes, status) VALUES
('TRF-001', '2024-01-15', 1, 1, 2, 3, 'Transfer laptop to North Branch Operations', 'Completed'),
('TRF-002', '2024-01-20', 2, 1, 1, 2, 'Transfer printer to Finance department', 'Pending'),
('TRF-003', '2024-02-01', 4, 2, 1, 1, 'Transfer MacBook to IT Department', 'Completed'),
('TRF-004', '2024-02-10', 3, 1, 2, 3, 'Transfer office desk to North Branch', 'Pending'),
('TRF-005', '2024-02-15', 5, 1, 2, 1, 'Transfer monitor to North Branch IT', 'Completed');
