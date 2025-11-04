// Load categories for form
async function loadCategories() {
    try {
        const response = await fetch('http://localhost:5051/api/categories');
        const categories = await response.json();
        
        const select = document.querySelector('select[name="category_id"]');
        select.innerHTML = '<option value="">Select Category</option>';
        categories.forEach(category => {
            select.innerHTML += `<option value="${category.id}">${category.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading categories:', error);
        alert('Failed to load categories');
    }
}

// Load branches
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

// Load departments based on selected branch
async function loadDepartments(branchId) {
    const departmentSelect = document.querySelector('select[name="department_id"]');
    departmentSelect.innerHTML = '<option value="">Select Department</option>';
    departmentSelect.disabled = true;

    try {
        const response = await fetch('http://localhost:5051/api/departments');
        const departments = await response.json();
        
        departments.forEach(dept => {
            departmentSelect.innerHTML += `<option value="${dept.id}">${dept.name}</option>`;
        });
        departmentSelect.disabled = false;
    } catch (error) {
        console.error('Error loading departments:', error);
        alert('Failed to load departments');
    }
}

// Load all departments on page load
async function loadAllDepartments() {
    try {
        const response = await fetch('http://localhost:5051/api/departments');
        const departments = await response.json();
        
        const select = document.querySelector('select[name="department_id"]');
        select.innerHTML = '<option value="">Select Department</option>';
        departments.forEach(dept => {
            select.innerHTML += `<option value="${dept.id}">${dept.name}</option>`;
        });
        select.disabled = false;
    } catch (error) {
        console.error('Error loading departments:', error);
        alert('Failed to load departments');
    }
}

// Load all assets
async function loadAssets() {
    try {
        const response = await fetch('http://localhost:5051/api/assets');
        const assets = await response.json();
        
        const tbody = document.querySelector('#assetTable tbody');
        tbody.innerHTML = '';
        
        assets.forEach(asset => {
            const imageCell = asset.image_url ? 
                `<img src="${asset.image_url}" alt="${asset.name}" style="max-width: 50px; max-height: 50px; cursor: pointer;" onclick="showImagePreview('${asset.image_url}', '${asset.name}')">` :
                'No Image';

            tbody.innerHTML += `
                <tr>
                    <td>${imageCell}</td>
                    <td>${asset.name}</td>
                    <td>${asset.category_name || 'N/A'}</td>
                    <td>${asset.model_name || 'N/A'}</td>
                    <td>${asset.quantity || 1}</td>
                    <td>${asset.department_name || 'Not Assigned'}</td>
                    <td>${asset.branch_name || 'Not Assigned'}</td>
                    <td>
                        <span class="badge ${getStatusBadgeClass(asset.status)}">${asset.status}</span>
                    </td>
                    <td>${asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString() : 'N/A'}</td>
                    <td>${asset.purchase_cost ? formatUSH(asset.purchase_cost) : 'N/A'}</td>
                    <td>
                        <button class="btn btn-sm btn-info" onclick="viewAsset(${asset.id})">View</button>
                        <button class="btn btn-sm btn-warning" onclick="editAsset(${asset.id})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteAsset(${asset.id})">Delete</button>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error loading assets:', error);
        alert('Failed to load assets');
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

// Format currency in UGX
function formatUGX(amount) {
    return new Intl.NumberFormat('en-UG', {
        style: 'currency',
        currency: 'UGX',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

// Get appropriate badge class based on status
function getStatusBadgeClass(status) {
    const statusClasses = {
        'Available': 'bg-success',
        'In Use': 'bg-primary',
        'Under Maintenance': 'bg-warning',
        'Retired': 'bg-danger'
    };
    return statusClasses[status] || 'bg-secondary';
}

// Save new asset
async function saveAsset() {
    const form = document.getElementById('addAssetForm');
    const formData = new FormData();

    const name = form.querySelector('[name="name"]').value;
    const category_id = form.querySelector('[name="category_id"]').value;
    const model_name = form.querySelector('[name="model_name"]').value;
    const status = form.querySelector('[name="status"]').value;
    const purchase_date = form.querySelector('[name="purchase_date"]').value;
    const purchase_cost = form.querySelector('[name="purchase_cost"]').value;
    const department_id = form.querySelector('[name="department_id"]').value;
    const branch_id = form.querySelector('[name="branch_id"]').value;
    const quantity = form.querySelector('[name="quantity"]').value;
    const imageInput = form.querySelector('input[name="image"]');

    // Debug logging
    console.log('Form data extracted:');
    console.log('Name:', name, '(length:', name ? name.length : 0, ')');
    console.log('Category ID:', category_id, '(type:', typeof category_id, ')');
    console.log('Status:', status, '(type:', typeof status, ')');
    console.log('Model name:', model_name);
    console.log('Purchase date:', purchase_date);
    console.log('Purchase cost:', purchase_cost);
    console.log('Department ID:', department_id);
    console.log('Branch ID:', branch_id);
    console.log('Quantity:', quantity);

    // Validate required fields with more specific error messages
    if (!name || name.trim() === '') {
        alert('Please enter an asset name');
        return;
    }
    if (!category_id || category_id === '') {
        alert('Please select a category');
        return;
    }
    if (!status || status === '') {
        alert('Please select a status');
        return;
    }

    // Image check
    const imageRequired = document.getElementById('imageRequired').checked;
    if (imageRequired && (!imageInput.files || !imageInput.files[0])) {
        alert('Please select an image for the asset');
        return;
    }

    try {
        // Add form data to FormData object
        formData.append('name', name);
        formData.append('category_id', category_id);
        formData.append('model_name', model_name || '');
        formData.append('status', status);
        formData.append('purchase_date', purchase_date || '');
        formData.append('purchase_cost', purchase_cost || '');
        formData.append('department_id', department_id || '');
        formData.append('branch_id', branch_id || '');
        formData.append('quantity', quantity || '1');

        // Add image if selected
        const imageRequired = document.getElementById('imageRequired').checked;
        if (imageRequired && imageInput.files && imageInput.files[0]) {
            formData.append('image', imageInput.files[0]);
        }

        const response = await fetch('http://localhost:5051/api/assets', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const result = await response.json().catch(() => ({ error: 'Unknown error' }));
            console.error('Server error response:', result);
            throw new Error(result.error || 'Failed to create asset');
        }

        const result = await response.json();

        // Image is already handled in the main request, no separate upload needed

        const modal = bootstrap.Modal.getInstance(document.getElementById('addAssetModal'));
        modal.hide();
        form.reset();
        document.getElementById('imageUploadSection').style.display = 'none';
        document.getElementById('imageRequired').checked = false;

        loadAssets();
        alert('Asset saved successfully!');
    } catch (error) {
        console.error('Error saving asset:', error);
        alert(error.message || 'Failed to save asset');
    }
}

// View asset details
async function viewAsset(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/assets/${id}`);
        const asset = await response.json();
        
        let details = `
            Name: ${asset.name}
            Type: ${asset.type}
            Model: ${asset.model_name || 'N/A'}
            Status: ${asset.status}
            Department: ${asset.department_name || 'Not Assigned'}
            Branch: ${asset.branch_name || 'Not Assigned'}
            Purchase Date: ${asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString() : 'N/A'}
            Purchase Cost: ${asset.purchase_cost ? formatUSH(asset.purchase_cost) : 'N/A'}
        `;
        
        alert(details);
    } catch (error) {
        console.error('Error loading asset:', error);
        alert('Failed to load asset details');
    }
}

// Edit asset
async function editAsset(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/assets/${id}`);
        const asset = await response.json();
        
        const form = document.getElementById('addAssetForm');
        form.querySelector('[name="name"]').value = asset.name;
        form.querySelector('[name="category_id"]').value = asset.category_id || '';
        form.querySelector('[name="model_name"]').value = asset.model_name || '';
        form.querySelector('[name="status"]').value = asset.status;
        form.querySelector('[name="purchase_date"]').value = asset.purchase_date || '';
        form.querySelector('[name="purchase_cost"]').value = asset.purchase_cost || '';
        form.querySelector('[name="branch_id"]').value = asset.branch_id || '';
        form.querySelector('[name="quantity"]').value = asset.quantity || 1;
        
        if (asset.branch_id) {
            await loadDepartments(asset.branch_id);
            form.querySelector('[name="department_id"]').value = asset.department_id || '';
        }
        
        const modal = new bootstrap.Modal(document.getElementById('addAssetModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading asset:', error);
        alert('Failed to load asset details');
    }
}

// Delete asset
async function deleteAsset(id) {
    if (!confirm('Are you sure you want to delete this asset?')) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:5051/api/assets/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            const result = await response.json();
            alert('Asset deleted successfully');
            loadAssets();
        } else {
            try {
                const result = await response.json();
                if (result.referenceCount && result.referenceCount > 0) {
                    const message = result.error + '\n\nWould you like to go to the Transfer page to remove these references?';
                    if (confirm(message)) {
                        window.location.href = 'transfer.html';
                    }
                } else {
                    alert(result.error || 'Failed to delete asset');
                }
            } catch (parseError) {
                alert(`Failed to delete asset (${response.status})`);
            }
        }
    } catch (error) {
        console.error('Error deleting asset:', error);
        alert('Network error while deleting asset');
    }
}

// Handle image required checkbox
function handleImageRequired() {
    const imageRequired = document.getElementById('imageRequired');
    const imageUploadSection = document.getElementById('imageUploadSection');
    const imageInput = document.querySelector('input[name="image"]');
    
    imageRequired.addEventListener('change', () => {
        imageUploadSection.style.display = imageRequired.checked ? 'block' : 'none';
        imageInput.required = imageRequired.checked;
    });
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    loadBranches();
    loadAllDepartments();
    loadAssets();

    document.querySelector('select[name="branch_id"]').addEventListener('change', (e) => {
        loadDepartments(e.target.value);
    });

    document.getElementById('imageRequired').addEventListener('change', handleImageRequired);
});

// Show image preview in modal
function showImagePreview(imageUrl, assetName) {
    const modal = new bootstrap.Modal(document.getElementById('imagePreviewModal'));
    const previewImage = document.getElementById('previewImage');
    const modalTitle = document.querySelector('#imagePreviewModal .modal-title');
    
    previewImage.src = imageUrl;
    previewImage.alt = assetName;
    modalTitle.textContent = `${assetName} - Image Preview`;
    
    modal.show();
}
