// Load branches for form
async function loadBranches() {
    try {
        const response = await fetch('http://localhost:5051/api/branches');
        const branches = await response.json();
        
        const select = document.querySelector('select[name="branch_id"]');
        select.innerHTML = '<option value="">Select Branch</option>';
        branches.forEach(branch => {
            select.innerHTML += `<option value="${branch.id}">${branch.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading branches:', error);
        alert('Failed to load branches');
    }
}

// Load sub-branches for form
async function loadSubBranches() {
    try {
        const response = await fetch('http://localhost:5051/api/sub-branches');
        const subBranches = await response.json();
        
        const select = document.querySelector('select[name="sub_branch_id"]');
        select.innerHTML = '<option value="">Select Sub-Branch</option>';
        subBranches.forEach(subBranch => {
            select.innerHTML += `<option value="${subBranch.id}">${subBranch.subBranchName}</option>`;
        });
    } catch (error) {
        console.error('Error loading sub-branches:', error);
        alert('Failed to load sub-branches');
    }
}

// Load departments for form
async function loadDepartments() {
    try {
        const response = await fetch('http://localhost:5051/api/departments');
        const departments = await response.json();
        
        const select = document.querySelector('select[name="department_id"]');
        select.innerHTML = '<option value="">Select Department</option>';
        departments.forEach(dept => {
            select.innerHTML += `<option value="${dept.id}">${dept.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading departments:', error);
        alert('Failed to load departments');
    }
}

// Load employees for assignment
async function loadEmployees() {
    try {
        const response = await fetch('http://localhost:5051/api/employees');
        const employees = await response.json();
        
        const select = document.querySelector('#assignAssetModal select[name="employee_id"]');
        select.innerHTML = '<option value="">Select Employee</option>';
        employees.forEach(employee => {
            select.innerHTML += `<option value="${employee.id}">${employee.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading employees:', error);
        alert('Failed to load employees');
    }
}

// Load all IT assets
async function loadITAssets() {
    try {
        const response = await fetch('http://localhost:5051/api/it-assets');
        const assets = await response.json();
        
        const tbody = document.querySelector('#itAssetTable tbody');
        tbody.innerHTML = '';
        
        assets.forEach(asset => {
            tbody.innerHTML += `
                <tr>
                    <td>${asset.invoice_number || 'N/A'}</td>
                    <td>${asset.name}</td>
                    <td>${asset.type || 'N/A'}</td>
                    <td>
                        <span class="badge ${getStatusBadgeClass(asset.status)}">${asset.status}</span>
                    </td>
                    <td>${asset.branch_name || 'Not Assigned'}</td>
                    <td>${asset.sub_branch_name || 'Not Assigned'}</td>
                    <td>${asset.department_name || 'Not Assigned'}</td>
                    <td>${asset.assigned_to_name || 'Not Assigned'}</td>
                    <td>${asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString() : 'N/A'}</td>
                    <td class="text-end">${asset.price ? formatUSH(asset.price) : 'N/A'}</td>
                    <td class="text-center">
                        <div class="btn-group" role="group">
                            <button class="btn btn-sm btn-info" onclick="viewITAsset(${asset.id})" title="View Details">
                                <i class="bi bi-eye"></i>
                            </button>
                            <button class="btn btn-sm btn-warning" onclick="editITAsset(${asset.id})" title="Edit">
                                <i class="bi bi-pencil"></i>
                            </button>
                            ${asset.status === 'Available' ? 
                                `<button class="btn btn-sm btn-success" onclick="showAssignModal(${asset.id})" title="Assign">
                                    <i class="bi bi-person-plus"></i>
                                </button>` : ''
                            }
                            <button class="btn btn-sm btn-danger" onclick="deleteITAsset(${asset.id})" title="Delete">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error loading IT assets:', error);
        alert('Failed to load IT assets');
    }
}

// Format currency in USH
function formatUSH(amount) {
    return new Intl.NumberFormat('en-UG', {
        style: 'currency',
        currency: 'UGX',
        currencyDisplay: 'code',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount).replace('UGX', 'USH');
}

// Get appropriate badge class based on status
function getStatusBadgeClass(status) {
    const statusClasses = {
        'Available': 'bg-success',
        'Assigned': 'bg-primary',
        'In Maintenance': 'bg-warning',
        'Disposed': 'bg-danger'
    };
    return statusClasses[status] || 'bg-secondary';
}

// Save new IT asset
async function saveITAsset() {
    const form = document.getElementById('addITAssetForm');
    const formData = new FormData(form);

    const assetData = {
        invoice_number: formData.get('invoice_number'),
        name: formData.get('name'),
        type: formData.get('type'),
        status: formData.get('status') || 'Available',
        branch_id: formData.get('branch_id') || null,
        sub_branch_id: formData.get('sub_branch_id') || null,
        department_id: formData.get('department_id') || null,
        purchase_date: formData.get('purchase_date') || null,
        price: formData.get('price') ? parseFloat(formData.get('price')) : null,
        notes: formData.get('notes')
    };

    // Validate required fields
    if (!assetData.invoice_number || assetData.invoice_number.trim() === '') {
        alert('Please enter an invoice number');
        return;
    }
    if (!assetData.name || assetData.name.trim() === '') {
        alert('Please enter an asset name');
        return;
    }
    if (!assetData.type || assetData.type === '') {
        alert('Please select an asset type');
        return;
    }
    if (!assetData.status || assetData.status === '') {
        alert('Please select a status');
        return;
    }

    try {
        const editingAssetId = form.dataset.editingId;
        const url = editingAssetId ? 
            `http://localhost:5051/api/it-assets/${editingAssetId}` : 
            'http://localhost:5051/api/it-assets';
        const method = editingAssetId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(assetData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Failed to save IT asset');
        }

        const modal = bootstrap.Modal.getInstance(document.getElementById('addITAssetModal'));
        modal.hide();
        form.reset();
        delete form.dataset.editingId;
        document.querySelector('#addITAssetModal .modal-title').textContent = 'Add IT Asset';

        loadITAssets();
        alert(editingAssetId ? 'IT Asset updated successfully!' : 'IT Asset saved successfully!');
    } catch (error) {
        console.error('Error saving IT asset:', error);
        alert(error.message || 'Failed to save IT asset');
    }
}

// View IT asset details
async function viewITAsset(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/it-assets/${id}`);
        const asset = await response.json();
        
        document.getElementById('viewITAssetInvoice').textContent = asset.invoice_number || 'N/A';
        document.getElementById('viewITAssetName').textContent = asset.name;
        document.getElementById('viewITAssetType').textContent = asset.type || 'N/A';
        document.getElementById('viewITAssetStatus').innerHTML = `<span class="badge ${getStatusBadgeClass(asset.status)}">${asset.status}</span>`;
        document.getElementById('viewITAssetBranch').textContent = asset.branch_name || 'Not Assigned';
        document.getElementById('viewITAssetSubBranch').textContent = asset.sub_branch_name || 'Not Assigned';
        document.getElementById('viewITAssetDepartment').textContent = asset.department_name || 'Not Assigned';
        document.getElementById('viewITAssetAssignedTo').textContent = asset.assigned_to_name || 'Not Assigned';
        document.getElementById('viewITAssetPurchaseDate').textContent = asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString() : 'N/A';
        document.getElementById('viewITAssetPrice').textContent = asset.price ? formatUSH(asset.price) : 'N/A';
        document.getElementById('viewITAssetNotes').textContent = asset.notes || 'No notes available';
        
        const modal = new bootstrap.Modal(document.getElementById('viewITAssetModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading IT asset:', error);
        alert('Failed to load IT asset details');
    }
}

// Edit IT asset
async function editITAsset(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/it-assets/${id}`);
        const asset = await response.json();
        
        const form = document.getElementById('addITAssetForm');
        form.querySelector('[name="invoice_number"]').value = asset.invoice_number || '';
        form.querySelector('[name="name"]').value = asset.name;
        form.querySelector('[name="type"]').value = asset.type || '';
        form.querySelector('[name="status"]').value = asset.status;
        form.querySelector('[name="branch_id"]').value = asset.branch_id || '';
        form.querySelector('[name="sub_branch_id"]').value = asset.sub_branch_id || '';
        form.querySelector('[name="department_id"]').value = asset.department_id || '';
        form.querySelector('[name="purchase_date"]').value = asset.purchase_date || '';
        form.querySelector('[name="price"]').value = asset.price || '';
        form.querySelector('[name="notes"]').value = asset.notes || '';
        
        form.dataset.editingId = id;
        document.querySelector('#addITAssetModal .modal-title').textContent = 'Edit IT Asset';
        
        const modal = new bootstrap.Modal(document.getElementById('addITAssetModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading IT asset:', error);
        alert('Failed to load IT asset details');
    }
}

// Delete IT asset
async function deleteITAsset(id) {
    if (!confirm('Are you sure you want to delete this IT asset?')) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:5051/api/it-assets/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadITAssets();
            alert('IT Asset deleted successfully!');
        } else {
            const result = await response.json();
            alert(result.error || 'Failed to delete IT asset');
        }
    } catch (error) {
        console.error('Error deleting IT asset:', error);
        alert('Failed to delete IT asset');
    }
}

// Show assign asset modal
function showAssignModal(assetId) {
    document.getElementById('assignAssetId').value = assetId;
    loadEmployees();
    const modal = new bootstrap.Modal(document.getElementById('assignAssetModal'));
    modal.show();
}

// Assign asset to employee
async function assignAsset() {
    const form = document.getElementById('assignAssetForm');
    const formData = new FormData(form);
    const assetId = formData.get('asset_id');
    const employeeId = formData.get('employee_id');

    if (!employeeId) {
        alert('Please select an employee');
        return;
    }

    try {
        const response = await fetch(`http://localhost:5051/api/it-assets/${assetId}/assign`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ employee_id: employeeId })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Failed to assign asset');
        }

        const modal = bootstrap.Modal.getInstance(document.getElementById('assignAssetModal'));
        modal.hide();
        form.reset();

        loadITAssets();
        alert('Asset assigned successfully!');
    } catch (error) {
        console.error('Error assigning asset:', error);
        alert(error.message || 'Failed to assign asset');
    }
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    loadBranches();
    loadSubBranches();
    loadDepartments();
    loadITAssets();

    // Reset form when modal is hidden
    document.getElementById('addITAssetModal').addEventListener('hidden.bs.modal', () => {
        const form = document.getElementById('addITAssetForm');
        form.reset();
        delete form.dataset.editingId;
        document.querySelector('#addITAssetModal .modal-title').textContent = 'Add IT Asset';
    });
});
