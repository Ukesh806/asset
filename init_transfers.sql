USE asset_management;

-- Ensure we have sample assets first
INSERT IGNORE INTO assets (id, name, type, status, purchase_date, purchase_cost, department_id, branch_id) VALUES
(1, 'Laptop Dell XPS', 'Computer', 'Active', '2023-01-15', 1200.00, 1, 1),
(2, 'HP Printer', 'Printer', 'Active', '2023-02-20', 500.00, 1, 1),
(3, 'Office Desk', 'Furniture', 'Active', '2023-03-10', 300.00, 2, 1),
(4, 'MacBook Pro', 'Computer', 'Active', '2023-04-05', 2000.00, 3, 2);

-- Clear existing transfers to avoid duplicates
DELETE FROM transfers;

-- Insert sample transfers with valid asset references
INSERT INTO transfers (transfer_id, transfer_date, asset_id, from_branch_id, to_branch_id, to_department_id, notes, status) VALUES
('TRF-001', '2024-01-15', 1, 1, 2, 3, 'Transfer laptop to North Branch Operations', 'Completed'),
('TRF-002', '2024-01-20', 2, 1, 1, 2, 'Transfer printer to Finance department', 'Pending'),
('TRF-003', '2024-02-01', 4, 2, 1, 1, 'Transfer MacBook to IT Department', 'Completed'),
('TRF-004', '2024-02-10', 3, 1, 2, 3, 'Transfer office desk to North Branch', 'Pending');

-- Verify the data with proper joins
SELECT 
    t.transfer_id,
    t.transfer_date,
    a.name as asset_name,
    fb.name as from_branch_name,
    tb.name as to_branch_name,
    d.name as to_department_name,
    t.status
FROM transfers t
LEFT JOIN assets a ON t.asset_id = a.id
LEFT JOIN branches fb ON t.from_branch_id = fb.id
LEFT JOIN branches tb ON t.to_branch_id = tb.id
LEFT JOIN departments d ON t.to_department_id = d.id
ORDER BY t.transfer_date DESC;
