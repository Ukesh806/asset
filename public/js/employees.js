// Fetch and display employees
async function reorderEmployeeIds() {
    try {
        const response = await fetch('http://localhost:5051/api/reorder-employees', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to reorder employee IDs');
        }
        
        await loadEmployees();
        showAlert('Employee IDs reordered successfully', 'success');
    } catch (error) {
        console.error('Error reordering employee IDs:', error);
        showAlert('Failed to reorder employee IDs', 'danger');
    }
}

async function loadEmployees() {
    try {
        const response = await fetch('http://localhost:5051/api/employees');
        const employees = await response.json();
        employees.sort((a, b) => a.id - b.id); // Sort by ID
        
        const tbody = document.querySelector('#employeesTable tbody');
        tbody.innerHTML = '';
        
        employees.forEach(employee => {
            tbody.innerHTML += `
                <tr class="employee-row">
                    <td data-label="ID">${employee.display_id || ''}</td>
                    <td data-label="Name">${employee.name || ''}</td>
                    <td data-label="Department" class="d-none d-md-table-cell">${employee.department_name || ''}</td>
                    <td data-label="Branch" class="d-none d-sm-table-cell">${employee.branch_name || ''}</td>
                    <td data-label="Actions" class="action-buttons">
                        <div class="btn-group" role="group">
                            <button class="btn btn-sm btn-primary me-1" onclick="editEmployee(${employee.id})" title="Edit">
                                <i class="fas fa-edit d-none d-md-inline"></i>
                                <span class="d-md-none">Edit</span>
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="deleteEmployee(${employee.id})" title="Delete">
                                <i class="fas fa-trash d-none d-md-inline"></i>
                                <span class="d-md-none">Delete</span>
                            </button>
                        </div>
                    </td>
                </tr>
                <!-- Mobile view card -->
                <tr class="d-md-none">
                    <td colspan="5" class="mobile-employee-card">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <strong>${employee.name || ''}</strong>
                            <span class="badge bg-secondary">ID: ${employee.display_id || ''}</span>
                        </div>
                        <div class="text-muted small">
                            <div>Department: ${employee.department_name || 'N/A'}</div>
                            <div>Branch: ${employee.branch_name || 'N/A'}</div>
                        </div>
                        <div class="mt-2">
                            <button class="btn btn-sm btn-primary me-1" onclick="editEmployee(${employee.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="deleteEmployee(${employee.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error loading employees:', error);
        alert('Failed to load employees');
    }
}

// Load departments for dropdown
async function loadDepartments() {
    try {
        const response = await fetch('http://localhost:5051/api/departments');
        const departments = await response.json();
        
        const select = document.querySelector('select[name="department"]');
        select.innerHTML = '<option value="">Select Department</option>';
        
        departments.forEach(dept => {
            select.innerHTML += `<option value="${dept.id}">${dept.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading departments:', error);
    }
}

// Load branches for dropdown
async function loadBranches() {
    try {
        const response = await fetch('http://localhost:5051/api/branches');
        const branches = await response.json();
        
        const select = document.querySelector('select[name="branch"]');
        select.innerHTML = '<option value="">Select Branch</option>';
        
        branches.forEach(branch => {
            select.innerHTML += `<option value="${branch.id}">${branch.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading branches:', error);
    }
}

// Save new employee
async function saveEmployee() {
    const form = document.getElementById('addEmployeeForm');
    const formData = new FormData(form);
    const employeeData = {
        name: formData.get('name'),
        department_id: formData.get('department'),
        branch_id: formData.get('branch'),
        password: formData.get('password'),
        role: formData.get('role')
    };

    try {
        const response = await fetch('http://localhost:5051/api/employees', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(employeeData)
        });

        if (response.ok) {
            const modal = bootstrap.Modal.getInstance(document.getElementById('addEmployeeModal'));
            modal.hide();
            loadEmployees();
            form.reset();
            showAlert('Employee added successfully', 'success');
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to save employee', 'danger');
        }
    } catch (error) {
        console.error('Error saving employee:', error);
        alert('Failed to save employee');
    }
}

// Edit employee
async function editEmployee(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/employees/${id}`);
        const employee = await response.json();
        
        // Populate form with employee data
        const form = document.getElementById('addEmployeeForm');
        form.querySelector('[name="name"]').value = employee.name;
        form.querySelector('[name="department"]').value = employee.department_id;
        form.querySelector('[name="branch"]').value = employee.branch_id;
        form.querySelector('[name="position"]').value = employee.position;
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('addEmployeeModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading employee:', error);
        alert('Failed to load employee details');
    }
}

// Delete employee
async function deleteEmployee(id) {
    if (!confirm('Are you sure you want to delete this employee?')) {
        return;
    }

    try {
        const response = await fetch(`/api/employees/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            const result = await response.json();
            alert('Employee deleted successfully');
            loadEmployees();
        } else {
            try {
                const result = await response.json();
                if (result.referenceCount && result.referenceCount > 0) {
                    let message = result.error + '\n\nWould you like to go to:';
                    if (result.assetCount > 0) message += '\n- Assets page to reassign assets?';
                    if (result.transferCount > 0) message += '\n- Transfer page to reassign transfers?';
                    
                    if (confirm(message)) {
                        if (result.assetCount > 0) {
                            window.location.href = 'assets.html';
                        } else {
                            window.location.href = 'transfer.html';
                        }
                    }
                } else {
                    alert(result.error || 'Failed to delete employee');
                }
            } catch (parseError) {
                alert(`Failed to delete employee (${response.status})`);
            }
        }
    } catch (error) {
        console.error('Error deleting employee:', error);
        alert('Network error while deleting employee');
    }
}

// Show alert message
function showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.insertBefore(alertDiv, document.body.firstChild);
    
    // Auto dismiss after 3 seconds
    setTimeout(() => {
        const bsAlert = new bootstrap.Alert(alertDiv);
        bsAlert.close();
    }, 3000);
}


// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    loadEmployees();
    loadDepartments();
    loadBranches();
});
