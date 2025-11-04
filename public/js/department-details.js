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
    }
}

// Fetch and display departments
async function loadDepartments() {
    try {
        const response = await fetch('http://localhost:5051/api/departments');
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(error.error || 'Failed to fetch departments');
        }
        const departments = await response.json();
        
        // Sort departments by ID
        departments.sort((a, b) => a.id - b.id);
        
        const tbody = document.querySelector('#departmentTable tbody');
        tbody.innerHTML = '';
        
        departments.forEach((dept, index) => {
            const displayId = index + 1; // Show sequential numbers starting from 1
            tbody.innerHTML += `
                <tr>
                    <td>${displayId}</td>
                    <td>${dept.name}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="editDepartment(${dept.id})">Edit</button>
                        ${dept.id === 1 ? '' : `<button class="btn btn-sm btn-danger" onclick="deleteDepartment(${dept.id})">Delete</button>`}
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error loading departments:', error);
        alert(`Error: ${error.message}`);
    }
}

// Save new department
async function saveDepartment() {
    const form = document.getElementById('addDepartmentForm');
    const formData = new FormData(form);
    const departmentData = Object.fromEntries(formData.entries());

    try {
        const response = await fetch('http://localhost:5051/api/departments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(departmentData)
        });

        if (response.ok) {
            const modal = bootstrap.Modal.getInstance(document.getElementById('addDepartmentModal'));
            modal.hide();
            loadDepartments();
            form.reset();
        } else {
            alert('Failed to save department');
        }
    } catch (error) {
        console.error('Error saving department:', error);
        alert('Failed to save department');
    }
}

// Edit department
async function editDepartment(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/departments/${id}`);
        const department = await response.json();
        
        // Populate form with department data
        const form = document.getElementById('addDepartmentForm');
        form.querySelector('[name="name"]').value = department.name;
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('addDepartmentModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading department:', error);
        alert('Failed to load department details');
    }
}

// Delete department
async function deleteDepartment(id) {
    // Prevent deletion of admin department
    if (id === 1) {
        alert('Cannot delete the admin department');
        return;
    }

    if (!confirm('Are you sure you want to delete this department?')) {
        return;
    }

    try {
        // First check if department exists
        const checkResponse = await fetch(`http://localhost:5051/api/departments/${id}`);
        if (!checkResponse.ok) {
            alert('Department not found');
            return;
        }

        const response = await fetch(`http://localhost:5051/api/departments/${id}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            const result = await response.json();
            alert('Department deleted successfully');
            loadDepartments();
        } else {
            try {
                const result = await response.json();
                if (result.referenceCount && result.referenceCount > 0) {
                    let message = result.error + '\n\nWould you like to go to:';
                    if (result.employeeCount > 0) message += '\n- Employee page to reassign employees?';
                    if (result.assetCount > 0) message += '\n- Assets page to reassign assets?';
                    
                    if (confirm(message)) {
                        if (result.employeeCount > 0) {
                            window.location.href = 'employees.html';
                        } else {
                            window.location.href = 'assets.html';
                        }
                    }
                } else {
                    alert(result.error || 'Failed to delete department');
                }
            } catch (parseError) {
                alert(`Failed to delete department (${response.status})`);
            }
        }
    } catch (error) {
        console.error('Error deleting department:', error);
        alert('Failed to delete department');
    }
}
// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    loadDepartments();
});
