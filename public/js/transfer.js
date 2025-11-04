// Load warehouse assets for transfer
async function loadWarehouseAssets() {
    try {
        const response = await fetch('http://localhost:5051/api/warehouse-assets');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const assets = await response.json();
        console.log('Loaded warehouse assets:', assets); // Debug log
        
        // Get all asset selects (including those in added items)
        const assetSelects = document.querySelectorAll('select[name="asset_id[]"]');
        assetSelects.forEach(select => {
            select.innerHTML = '<option value="">Select Asset</option>';
            if (Array.isArray(assets) && assets.length > 0) {
                assets.forEach(asset => {
                    console.log('Processing asset:', asset); // Debug log
                    const option = document.createElement('option');
                    option.value = asset.id;
                    
                    // Build asset display text safely
                    let displayText = '';
                    if (asset.name) {
                        displayText = asset.name;
                        if (asset.type) {
                            displayText += ` (${asset.type})`;
                        }
                    } else {
                        displayText = `Asset ID: ${asset.id}`;
                    }
                    
                    option.textContent = displayText;
                    select.appendChild(option);
                });
            } else {
                // Add message when no assets available
                const option = document.createElement('option');
                option.value = '';
                option.textContent = 'No assets available';
                option.disabled = true;
                select.appendChild(option);
            }
        });
    } catch (error) {
        console.error('Error loading warehouse assets:', error);
        
        // Show error in dropdown
        const assetSelects = document.querySelectorAll('select[name="asset_id[]"]');
        assetSelects.forEach(select => {
            select.innerHTML = '<option value="">Failed to load assets</option>';
        });
        
        // Show error message to user
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-danger mt-3';
        errorDiv.textContent = 'Failed to load warehouse assets. Please check server connection.';
        const transferItemsContainer = document.getElementById('transferItems');
        if (transferItemsContainer) {
            transferItemsContainer.appendChild(errorDiv);
        }
    }
}

// Load assets for a specific select element
async function loadAssetsForSelect(selectElement) {
    try {
        const response = await fetch('http://localhost:5051/api/warehouse-assets');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const assets = await response.json();
        
        selectElement.innerHTML = '<option value="">Select Asset</option>';
        if (Array.isArray(assets) && assets.length > 0) {
            assets.forEach(asset => {
                const option = document.createElement('option');
                option.value = asset.id;
                
                // Build asset display text safely
                let displayText = '';
                if (asset.name) {
                    displayText = asset.name;
                    if (asset.type) {
                        displayText += ` (${asset.type})`;
                    }
                } else {
                    displayText = `Asset ID: ${asset.id}`;
                }
                
                option.textContent = displayText;
                selectElement.appendChild(option);
            });
        } else {
            const option = document.createElement('option');
            option.value = '';
            option.textContent = 'No assets available';
            option.disabled = true;
            selectElement.appendChild(option);
        }
    } catch (error) {
        console.error('Error loading assets for select:', error);
        selectElement.innerHTML = '<option value="">Failed to load assets</option>';
    }
}

// Load branches
async function loadBranches() {
    try {
        const response = await fetch('http://localhost:5051/api/branches');
        const branches = await response.json();
        
        const select = document.querySelector('select[name="to_branch_id"]');
        select.innerHTML = '<option value="">Select Branch</option>';
        branches.forEach(branch => {
            select.innerHTML += `<option value="${branch.id}">${branch.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading branches:', error);
        // Show error message to user
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-danger mt-3';
        errorDiv.textContent = 'Failed to load branches. Please try again later.';
        const transferItemsContainer = document.getElementById('transferItems');
        if (transferItemsContainer) {
            transferItemsContainer.appendChild(errorDiv);
        }
    }
}

// Load departments based on selected branch
async function loadDepartments(branchId = null) {
    try {
        const response = await fetch('http://localhost:5051/api/departments');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const departments = await response.json();
        
        const select = document.querySelector('select[name="to_department_id"]');
        if (!select) return;

        select.innerHTML = '<option value="">Select Department</option>';
        if (Array.isArray(departments)) {
            departments.forEach(dept => {
                const option = document.createElement('option');
                option.value = dept.id;
                option.textContent = dept.name;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading departments:', error);
        // Show error message to user
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-danger mt-3';
        errorDiv.textContent = 'Failed to load departments. Please try again later.';
        const transferItemsContainer = document.getElementById('transferItems');
        if (transferItemsContainer) {
            transferItemsContainer.appendChild(errorDiv);
        }
    }
}

// Update from branch when asset is selected
function updateFromBranch(assetSelect) {
    const selectedOption = assetSelect.options[assetSelect.selectedIndex];
    const branchId = selectedOption.getAttribute('data-branch');
    const fromBranchSelect = document.querySelector('select[name="from_branch_id"]');
    
    // Get branch name
    fetch(`http://localhost:5051/api/branches/${branchId}`)
        .then(response => response.json())
        .then(branch => {
            fromBranchSelect.innerHTML = `<option value="${branch.id}">${branch.name}</option>`;
        })
        .catch(error => console.error('Error loading from branch:', error));
}

// Load all transfers
async function loadTransfers() {
    try {
        const response = await fetch('http://localhost:5051/api/transfers');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const transfers = await response.json();
        console.log('Loaded transfers:', transfers); // Debug log
        
        // Additional debug for asset names
        transfers.forEach((transfer, index) => {
            if (transfer.asset_id && !transfer.asset_name) {
                console.warn(`Transfer ${index + 1} (ID: ${transfer.id}) has asset_id ${transfer.asset_id} but no asset_name`);
            }
        });
        
        const tableBody = document.querySelector('#transferTable tbody');
        if (!tableBody) {
            console.error('Transfer table body not found');
            return;
        }

        tableBody.innerHTML = '';
        
        if (Array.isArray(transfers) && transfers.length > 0) {
            transfers.forEach(transfer => {
                // console.log('Processing transfer:', transfer); // Debug log removed
                const row = document.createElement('tr');
                
                // Format date properly
                const formattedDate = transfer.transfer_date ? new Date(transfer.transfer_date).toLocaleDateString() : 'N/A';
                
                // Handle asset name display properly
                let assetDisplay = transfer.asset_name;
                if (!assetDisplay || assetDisplay === null) {
                    if (transfer.asset_id && transfer.asset_id !== null) {
                        assetDisplay = `<span class="text-warning">Asset ID: ${transfer.asset_id}</span>`;
                        // Only log warning for valid asset_id that couldn't be resolved
                        console.warn('Transfer with valid asset_id but missing asset name:', {
                            transfer_id: transfer.transfer_id,
                            asset_id: transfer.asset_id
                        });
                    } else {
                        assetDisplay = `<span class="text-muted">No Asset Assigned</span>`;
                    }
                }
                
                row.innerHTML = `
                    <td>${transfer.transfer_id || transfer.id || 'N/A'}</td>
                    <td>${formattedDate}</td>
                    <td>${assetDisplay}</td>
                    <td>${transfer.from_branch_name || 'Warehouse'}</td>
                    <td>${transfer.to_branch_name || 'N/A'}</td>
                    <td>${transfer.to_department_name || 'N/A'}</td>
                    <td>$${parseFloat(transfer.price || 0).toFixed(2)}</td>
                    <td><span class="badge ${getStatusBadgeClass(transfer.status)}">${transfer.status || 'Pending'}</span></td>
                    <td>
                        <button class="btn btn-sm btn-info" onclick="viewTransfer(${transfer.id})" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteTransfer(${transfer.id})" title="Delete Transfer">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
        } else {
            // Show message when no transfers found
            const row = document.createElement('tr');
            row.innerHTML = `
                <td colspan="9" class="text-center text-muted">
                    <i class="fas fa-info-circle me-2"></i>
                    No transfers found. Click "New Transfer" to create one.
                </td>
            `;
            tableBody.appendChild(row);
        }
    } catch (error) {
        console.error('Error loading transfers:', error);
        
        // Show error message in table
        const tableBody = document.querySelector('#transferTable tbody');
        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="9" class="text-center text-danger">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        Failed to load transfers. Please check server connection.
                    </td>
                </tr>
            `;
        }
    }
}

// Get appropriate badge class based on status
function getStatusBadgeClass(status) {
    const statusClasses = {
        'Pending': 'bg-warning',
        'Completed': 'bg-success',
        'Cancelled': 'bg-danger'
    };
    return statusClasses[status] || 'bg-secondary';
}

// Save new transfer
async function saveTransfer() {
    const form = document.getElementById('transferForm');
    const formData = new FormData(form);
    
    const transferData = {
        transfer_date: formData.get('transfer_date'),
        asset_id: formData.get('asset_id'),
        from_branch_id: formData.get('from_branch_id'),
        to_branch_id: formData.get('to_branch_id'),
        to_department_id: formData.get('to_department_id'),
        notes: formData.get('notes'),
        status: 'Pending'
    };

    try {
        const response = await fetch('http://localhost:5051/api/transfers', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(transferData)
        });

        if (response.ok) {
            const modal = bootstrap.Modal.getInstance(document.getElementById('transferModal'));
            modal.hide();
            loadTransfers();
            form.reset();
        } else {
            alert('Failed to save transfer');
        }
    } catch (error) {
        console.error('Error saving transfer:', error);
        alert('Failed to save transfer');
    }
}

// View transfer details
async function viewTransfer(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/transfers/${id}`);
        const transfer = await response.json();
        
        // Show transfer details in a modal or redirect to a details page
        alert(`Transfer details for Transfer #${transfer.transfer_id}`);
    } catch (error) {
        console.error('Error loading transfer:', error);
        alert('Failed to load transfer details');
    }
}

// Delete transfer
async function deleteTransfer(id) {
    if (!confirm('Are you sure you want to delete this transfer?')) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:5051/api/transfers/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadTransfers();
            alert('Transfer deleted successfully');
        } else {
            alert('Failed to delete transfer');
        }
    } catch (error) {
        console.error('Error deleting transfer:', error);
        alert('Failed to delete transfer');
    }
}

// Cancel transfer
async function cancelTransfer(id) {
    if (!confirm('Are you sure you want to cancel this transfer?')) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:5051/api/transfers/${id}/cancel`, {
            method: 'PUT'
        });

        if (response.ok) {
            loadTransfers();
        } else {
            alert('Failed to cancel transfer');
        }
    } catch (error) {
        console.error('Error cancelling transfer:', error);
        alert('Failed to cancel transfer');
    }
}

// Add functions to handle transfer items

function addTransferItem() {
    if (!transferItemsContainer) {
        console.error('Transfer items container not found');
        return;
    }

    const item = document.createElement('div');
    item.className = 'transfer-item mb-3';
    item.innerHTML = `
        <div class="row">
            <div class="col-md-4">
                <div class="form-group">
                    <label class="form-label">Asset</label>
                    <select name="asset_id[]" class="form-select" required>
                        <option value="">Select Asset</option>
                    </select>
                </div>
            </div>
            <div class="col-md-4">
                <div class="form-group">
                    <label class="form-label">Quantity</label>
                    <input type="number" name="quantity[]" class="form-control" min="1" required>
                </div>
            </div>
            <div class="col-md-3">
                <div class="form-group">
                    <label class="form-label">Price</label>
                    <input type="number" name="price[]" class="form-control" step="0.01" required>
                </div>
            </div>
            <div class="col-md-1 d-flex align-items-end">
                <button type="button" class="btn btn-sm btn-danger remove-item">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>
    `;

    transferItemsContainer.appendChild(item);
    if (noItemsMessage) {
        noItemsMessage.style.display = 'none';
    }
    
    // Load asset options specifically for the new select
    const newSelect = item.querySelector('select[name="asset_id[]"]');
    if (newSelect) {
        loadAssetsForSelect(newSelect);
    }
}

function removeTransferItem(item) {
    if (!item) return;
    
    item.remove();
    
    // Show no items message if no items left
    if (transferItemsContainer && transferItemsContainer.children.length === 0 && noItemsMessage) {
        noItemsMessage.style.display = 'block';
    }
}

// Initialize DOM elements
let transferItemsContainer = null;
let noItemsMessage = null;

// Event listeners
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Wait for the modal to be loaded
        const modalElement = document.getElementById('transferModal');
        if (!modalElement) {
            console.error('Transfer modal not found');
            return;
        }
        const modal = new bootstrap.Modal(modalElement);

        // Initialize form elements
        const employeeSearch = document.getElementById('employeeSearch');
        const employeeResults = document.getElementById('employeeResults');
        const assignedToSelect = document.getElementById('assignedToSelect');
        const transferForm = document.getElementById('transferForm');
        
        if (!transferForm) {
            console.error('Transfer form not found');
            return;
        }

        const assetSelect = transferForm.querySelector('select[name="asset_id[]"]');
        const toBranchSelect = transferForm.querySelector('select[name="to_branch_id"]');
        const toDepartmentSelect = transferForm.querySelector('select[name="to_department_id"]');

        // Initialize items container
        transferItemsContainer = document.getElementById('transferItems');
        noItemsMessage = document.getElementById('noItemsMessage');

        if (!transferItemsContainer) {
            console.error('Transfer items container not found');
            return;
        }

        // Initialize event listeners
        transferItemsContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-item')) {
                removeTransferItem(e.target.closest('.transfer-item'));
            }
        });

        // Load initial data
        await loadBranches();
        await loadWarehouseAssets();
        await loadDepartments();
        await loadTransfers();

        // Set up branch change handler
        if (toBranchSelect) {
            toBranchSelect.addEventListener('change', async () => {
                const branchId = toBranchSelect.value;
                if (branchId) {
                    await loadDepartments(branchId);
                }
            });
        }

        // Initialize form submission
        transferForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(transferForm);
            const items = Array.from(transferItemsContainer.querySelectorAll('.transfer-item')).map(item => {
                const assetId = item.querySelector('select[name="asset_id[]"]').value;
                const quantity = item.querySelector('input[name="quantity[]"]').value;
                const price = item.querySelector('input[name="price[]"]').value;
                return { asset_id: assetId, quantity: quantity, price: price };
            });

            const transferData = {
                transfer_date: formData.get('transfer_date'),
                from_warehouse: formData.get('from_warehouse'),
                to_branch_id: formData.get('to_branch_id'),
                to_department_id: formData.get('to_department_id'),
                assigned_to: formData.get('assigned_to'),
                items: items
            };

            try {
                const response = await fetch('http://localhost:5051/api/transfers', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(transferData)
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const result = await response.json();
                console.log('Transfer created successfully:', result);
                
                // Reset form
                transferForm.reset();
                transferItemsContainer.innerHTML = '';
                noItemsMessage.style.display = 'block';
                
                // Show success message
                const successDiv = document.createElement('div');
                successDiv.className = 'alert alert-success mt-3';
                successDiv.textContent = 'Transfer created successfully!';
                transferItemsContainer.appendChild(successDiv);

                // Close modal
                modal.hide();
                
                // Reload transfers to show the new one
                await loadTransfers();
            } catch (error) {
                console.error('Error creating transfer:', error);
                const errorDiv = document.createElement('div');
                errorDiv.className = 'alert alert-danger mt-3';
                errorDiv.textContent = 'Failed to create transfer. Please try again.';
                transferItemsContainer.appendChild(errorDiv);
            }
        });
    } catch (error) {
        console.error('Error initializing transfer page:', error);
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-danger mt-3';
        errorDiv.textContent = 'Failed to initialize transfer page. Please refresh the page.';
        if (transferItemsContainer) {
            transferItemsContainer.appendChild(errorDiv);
        }
    }
});
