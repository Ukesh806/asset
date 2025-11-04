let branchModal = null;

document.addEventListener('DOMContentLoaded', () => {
    loadBranches();
    setupEventListeners();
    branchModal = new bootstrap.Modal(document.getElementById('branchModal'));
});

function setupEventListeners() {
    const form = document.getElementById('branchForm');
    if (form) {
        form.addEventListener('submit', saveBranch);
    }
}

async function loadBranches() {
    const tbody = document.querySelector('#branchTable tbody');
    tbody.innerHTML = '';

    try {
        const res = await fetch('http://localhost:5051/api/branches');
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

        const branches = await res.json();

        if (branches.length === 0) {
            tbody.innerHTML = `<tr><td colspan="2" class="text-center">No branches found.</td></tr>`;
            return;
        }

        branches.forEach(branch => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${escapeHtml(branch.name)}</td>
                <td>
                    <button class="btn btn-sm btn-primary me-2" onclick="editBranch(${branch.id})">Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteBranch(${branch.id})">Delete</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (err) {
        console.error('Error loading branches:', err);
        tbody.innerHTML = `<tr><td colspan="2" class="text-center text-danger">Error loading branches</td></tr>`;
    }
}

window.saveBranch = async function(e) {
    e.preventDefault();

    const form = document.getElementById('branchForm');
    const formData = new FormData(form);
    const id = formData.get('id');
    const payload = {
        name: formData.get('name')
    };

    const method = id ? 'PUT' : 'POST';
    const url = `http://localhost:5051/api/branches${id ? '/' + id : ''}`;

    try {
        const res = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const error = await res.json();
            console.error('API response error:', error);
            throw new Error(error.message || error.details || 'Failed to save branch');
        }

        form.reset();
        branchModal.hide();
        loadBranches();
        showAlert(`Branch ${id ? 'updated' : 'added'} successfully`, 'success');
    } catch (err) {
        console.error('Error saving branch:', err);
        showAlert(err.message, 'danger');
    }
};

async function editBranch(id) {
    try {
        const res = await fetch(`http://localhost:5051/api/branches/${id}`);
        if (!res.ok) throw new Error('Failed to fetch branch');

        const branch = await res.json();
        const form = document.getElementById('branchForm');
        form.querySelector('[name="id"]').value = branch.id;
        form.querySelector('[name="name"]').value = branch.name;

        branchModal.show();
    } catch (err) {
        console.error('Error loading branch:', err);
        showAlert('Failed to load branch details', 'danger');
    }
}

async function deleteBranch(id) {
    if (!confirm('Are you sure you want to delete this branch?')) {
        return;
    }

    try {
        const response = await fetch(`/api/branches/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            const result = await response.json();
            alert('Branch deleted successfully');
            loadBranches();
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
                    alert(result.error || 'Failed to delete branch');
                }
            } catch (parseError) {
                alert(`Failed to delete branch (${response.status})`);
            }
        }
    } catch (error) {
        console.error('Error deleting branch:', error);
        alert('Network error while deleting branch');
    }
}

function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function showAlert(message, type = 'success') {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show mt-3`;
    alert.role = 'alert';
    alert.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    const alertContainer = document.getElementById('alertContainer') || document.body;
    alertContainer.appendChild(alert);
    setTimeout(() => alert.remove(), 4000);
}