USE asset_management;

-- First, let's check if we have any transfers
-- If there are no transfers, insert some sample data

-- Insert sample transfers using existing assets
INSERT INTO transfers (transfer_id, transfer_date, asset_id, from_branch_id, to_branch_id, to_department_id, notes, status) VALUES
('TRF-001', '2024-01-15', 1, 1, 2, 3, 'Transfer laptop to North Branch Operations', 'Completed'),
('TRF-002', '2024-01-20', 2, 1, 1, 2, 'Transfer printer to Finance department', 'Pending'),
('TRF-003', '2024-02-01', 4, 2, 1, 1, 'Transfer MacBook to IT Department', 'Completed')
ON DUPLICATE KEY UPDATE transfer_id = VALUES(transfer_id);

-- Verify the data
SELECT 
    t.id,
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
