USE asset_management;

-- Ensure assets table has proper data
INSERT INTO assets (id, name, type, status, purchase_date, purchase_cost, department_id, branch_id) VALUES
(1, 'Laptop Dell XPS', 'Computer', 'Active', '2023-01-15', 1200.00, 1, 1),
(2, 'HP Printer', 'Printer', 'Active', '2023-02-20', 500.00, 1, 1),
(3, 'Office Desk', 'Furniture', 'Active', '2023-03-10', 300.00, 2, 1),
(4, 'MacBook Pro', 'Computer', 'Active', '2023-04-05', 2000.00, 3, 2),
(5, 'Monitor Samsung', 'Monitor', 'Active', '2023-05-01', 350.00, 1, 1)
ON DUPLICATE KEY UPDATE 
name = VALUES(name),
type = VALUES(type),
status = VALUES(status);

-- Clear and recreate transfers with valid asset references
TRUNCATE TABLE transfers;

INSERT INTO transfers (transfer_id, transfer_date, asset_id, from_branch_id, to_branch_id, to_department_id, notes, status) VALUES
('TRF-001', '2024-01-15', 1, 1, 2, 3, 'Transfer laptop to North Branch Operations', 'Completed'),
('TRF-002', '2024-01-20', 2, 1, 1, 2, 'Transfer printer to Finance department', 'Pending'),
('TRF-003', '2024-02-01', 4, 2, 1, 1, 'Transfer MacBook to IT Department', 'Completed'),
('TRF-004', '2024-02-10', 3, 1, 2, 3, 'Transfer office desk to North Branch', 'Pending'),
('TRF-005', '2024-02-15', 5, 1, 2, 1, 'Transfer monitor to North Branch IT', 'Completed');

-- Verify the fix
SELECT 
    t.transfer_id,
    t.asset_id,
    a.name as asset_name,
    t.status
FROM transfers t
LEFT JOIN assets a ON t.asset_id = a.id
ORDER BY t.id;
